import re
import io
from urllib.parse import urlparse
from datetime import datetime
from typing import Optional, List, Tuple
from sqlalchemy.orm import Session
from sqlalchemy import or_, and_, func
from app.models.lead import Lead
from app.schemas.lead import LeadCreate, LeadUpdate
import pandas as pd


def normalize_company_name(name: str) -> str:
    """Lowercase, strip punctuation, remove common business suffixes."""
    name = name.lower().strip()
    name = re.sub(r"[^\w\s]", "", name)
    suffixes = ["inc", "llc", "ltd", "limited", "corp", "corporation", "co", "company", "pvt", "private"]
    words = name.split()
    words = [w for w in words if w not in suffixes]
    return " ".join(words).strip()


def extract_domain(website: Optional[str]) -> Optional[str]:
    if not website:
        return None
    try:
        if not website.startswith("http"):
            website = "http://" + website
        parsed = urlparse(website)
        domain = parsed.netloc.lower()
        domain = re.sub(r"^www\.", "", domain)
        return domain if domain else None
    except Exception:
        return None


def is_duplicate(db: Session, company_name: str, email: Optional[str], website: Optional[str]) -> bool:
    normalized = normalize_company_name(company_name)
    domain = extract_domain(website)

    checks = []

    # Check normalized name
    name_match = db.query(Lead).filter(Lead.normalized_company_name == normalized).first()
    if name_match:
        return True

    # Check email
    if email:
        email_match = db.query(Lead).filter(
            Lead.email == email.lower().strip()
        ).first()
        if email_match:
            return True

    # Check domain
    if domain:
        domain_match = db.query(Lead).filter(Lead.domain == domain).first()
        if domain_match:
            return True

    return False


def create_lead(db: Session, data: LeadCreate, search_id: Optional[int] = None) -> Tuple[Optional[Lead], bool]:
    """Returns (lead, is_duplicate). If duplicate, returns existing lead."""
    if is_duplicate(db, data.company_name, data.email, data.website):
        return None, True

    email = data.email.lower().strip() if data.email else None
    lead = Lead(
        company_name=data.company_name,
        contact_name=data.contact_name,
        designation=data.designation,
        email=email,
        phone=data.phone,
        website=data.website,
        country=data.country,
        state=data.state,
        city=data.city,
        category=data.category,
        source_url=data.source_url,
        normalized_company_name=normalize_company_name(data.company_name),
        domain=extract_domain(data.website),
        search_id=search_id,
    )
    db.add(lead)
    db.commit()
    db.refresh(lead)
    return lead, False


def get_leads(
    db: Session,
    page: int = 1,
    size: int = 20,
    search: Optional[str] = None,
    country: Optional[str] = None,
    category: Optional[str] = None,
    email_status: Optional[str] = None,
    classification: Optional[str] = None,
    sort_by: str = "created_at",
    sort_dir: str = "desc",
) -> Tuple[List[Lead], int]:
    query = db.query(Lead)

    if search:
        pattern = f"%{search}%"
        query = query.filter(
            or_(
                Lead.company_name.ilike(pattern),
                Lead.contact_name.ilike(pattern),
                Lead.email.ilike(pattern),
                Lead.city.ilike(pattern),
            )
        )

    if country:
        query = query.filter(Lead.country.ilike(f"%{country}%"))

    if category:
        query = query.filter(Lead.category.ilike(f"%{category}%"))

    if email_status:
        query = query.filter(Lead.email_status == email_status)

    if classification:
        from app.models.ai_classification import AIClassification
        query = query.join(AIClassification, Lead.id == AIClassification.lead_id).filter(
            AIClassification.classification == classification
        )

    total = query.count()

    sort_col = getattr(Lead, sort_by, Lead.created_at)
    if sort_dir == "desc":
        query = query.order_by(sort_col.desc())
    else:
        query = query.order_by(sort_col.asc())

    items = query.offset((page - 1) * size).limit(size).all()
    return items, total


def update_lead(db: Session, lead_id: int, data: LeadUpdate) -> Optional[Lead]:
    lead = db.query(Lead).filter(Lead.id == lead_id).first()
    if not lead:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(lead, field, value)
    if data.company_name:
        lead.normalized_company_name = normalize_company_name(data.company_name)
    if data.website:
        lead.domain = extract_domain(data.website)
    lead.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(lead)
    return lead


def delete_lead(db: Session, lead_id: int) -> bool:
    lead = db.query(Lead).filter(Lead.id == lead_id).first()
    if not lead:
        return False
    db.delete(lead)
    db.commit()
    return True


def bulk_delete_leads(db: Session, lead_ids: List[int]) -> int:
    count = db.query(Lead).filter(Lead.id.in_(lead_ids)).delete(synchronize_session=False)
    db.commit()
    return count


def import_leads_from_csv(db: Session, csv_content: bytes) -> dict:
    try:
        df = pd.read_csv(io.BytesIO(csv_content))
        df.columns = [c.lower().strip().replace(" ", "_") for c in df.columns]
    except Exception as e:
        return {"error": str(e), "imported": 0, "duplicates": 0, "total": 0}

    imported = 0
    duplicates = 0
    errors = 0

    for _, row in df.iterrows():
        try:
            data = LeadCreate(
                company_name=str(row.get("company_name", "")).strip() or "Unknown",
                contact_name=str(row.get("contact_name", "")) or None,
                designation=str(row.get("designation", "")) or None,
                email=str(row.get("email", "")) or None,
                phone=str(row.get("phone", "")) or None,
                website=str(row.get("website", "")) or None,
                country=str(row.get("country", "")) or None,
                state=str(row.get("state", "")) or None,
                city=str(row.get("city", "")) or None,
                category=str(row.get("category", "")) or None,
                source_url=str(row.get("source_url", "")) or None,
            )
            # Clean up "nan" strings
            for f in ["contact_name", "designation", "email", "phone", "website",
                      "country", "state", "city", "category", "source_url"]:
                v = getattr(data, f)
                if v and v.lower() in ("nan", "none", ""):
                    setattr(data, f, None)

            lead, is_dup = create_lead(db, data)
            if is_dup:
                duplicates += 1
            else:
                imported += 1
        except Exception:
            errors += 1

    return {
        "imported": imported,
        "duplicates": duplicates,
        "errors": errors,
        "total": imported + duplicates + errors,
    }
