import re
import dns.resolver
from datetime import datetime
from typing import Tuple
from sqlalchemy.orm import Session
from app.models.lead import Lead


EMAIL_REGEX = re.compile(r"^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$")


def validate_syntax(email: str) -> bool:
    return bool(EMAIL_REGEX.match(email))


def check_mx_record(domain: str) -> bool:
    """Returns True if the domain has at least one MX record."""
    try:
        answers = dns.resolver.resolve(domain, "MX", lifetime=5)
        return len(answers) > 0
    except Exception:
        return False


def validate_email(email: str) -> Tuple[str, str]:
    """
    Returns (status, reason).
    status: 'valid' | 'invalid' | 'unknown'
    
    Note: This performs syntax + MX record checks only.
    It cannot confirm whether a specific mailbox exists.
    """
    if not email or not email.strip():
        return "invalid", "Empty email address"

    email = email.strip().lower()

    if not validate_syntax(email):
        return "invalid", "Invalid email syntax"

    domain = email.split("@")[1]
    has_mx = check_mx_record(domain)

    if not has_mx:
        return "invalid", f"No MX records found for domain: {domain}"

    # Syntax valid + domain has MX = likely valid, but mailbox existence not confirmed
    return "valid", f"Syntax valid; domain {domain} has MX records (mailbox existence not verified)"


def validate_lead_email(db: Session, lead_id: int) -> dict:
    lead = db.query(Lead).filter(Lead.id == lead_id).first()
    if not lead:
        return {"error": "Lead not found"}

    if not lead.email:
        lead.email_status = "invalid"
        lead.email_validated_at = datetime.utcnow()
        db.commit()
        return {"lead_id": lead_id, "email": None, "status": "invalid", "reason": "No email address"}

    status, reason = validate_email(lead.email)
    lead.email_status = status
    lead.email_validated_at = datetime.utcnow()
    db.commit()

    return {
        "lead_id": lead_id,
        "email": lead.email,
        "status": status,
        "reason": reason,
    }


def validate_leads_bulk(db: Session, lead_ids: list) -> list:
    results = []
    for lead_id in lead_ids:
        result = validate_lead_email(db, lead_id)
        results.append(result)
    return results
