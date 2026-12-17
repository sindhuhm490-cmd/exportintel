import io
import csv
from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from typing import List, Optional
from app.database.session import get_db
from app.core.deps import get_current_user
from app.models.user import User
from app.schemas.lead import LeadCreate, LeadUpdate, LeadOut, LeadListResponse
from app.services.lead_service import (
    create_lead, get_leads, update_lead, delete_lead,
    bulk_delete_leads, import_leads_from_csv
)

router = APIRouter(prefix="/api/leads", tags=["Lead Management"])


@router.get("", response_model=LeadListResponse)
def list_leads(
    page: int = Query(1, ge=1),
    size: int = Query(20, ge=1, le=100),
    search: Optional[str] = None,
    country: Optional[str] = None,
    category: Optional[str] = None,
    email_status: Optional[str] = None,
    classification: Optional[str] = None,
    sort_by: str = Query("created_at", pattern="^(company_name|created_at|country|category)$"),
    sort_dir: str = Query("desc", pattern="^(asc|desc)$"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    items, total = get_leads(
        db, page, size, search, country, category, email_status, classification, sort_by, sort_dir
    )
    import math
    return LeadListResponse(
        items=items,
        total=total,
        page=page,
        size=size,
        pages=math.ceil(total / size) if total else 0,
    )


@router.post("", response_model=LeadOut, status_code=201)
def add_lead(
    payload: LeadCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    lead, is_dup = create_lead(db, payload)
    if is_dup:
        raise HTTPException(status_code=409, detail="Duplicate lead detected (same company name, email, or website domain)")
    return lead


@router.put("/{lead_id}", response_model=LeadOut)
def edit_lead(
    lead_id: int,
    payload: LeadUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    lead = update_lead(db, lead_id, payload)
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    return lead


@router.delete("/{lead_id}")
def remove_lead(
    lead_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    success = delete_lead(db, lead_id)
    if not success:
        raise HTTPException(status_code=404, detail="Lead not found")
    return {"message": "Lead deleted"}


@router.delete("")
def bulk_delete(
    lead_ids: List[int],
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    count = bulk_delete_leads(db, lead_ids)
    return {"message": f"Deleted {count} leads"}


@router.post("/import")
async def import_csv(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if not file.filename.endswith(".csv"):
        raise HTTPException(status_code=400, detail="Only CSV files are accepted")
    content = await file.read()
    result = import_leads_from_csv(db, content)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/export")
def export_csv(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    items, _ = get_leads(db, page=1, size=10000)

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow([
        "id", "company_name", "contact_name", "designation", "email", "phone",
        "website", "country", "state", "city", "category", "source_url",
        "email_status", "ai_classification", "relevance_score", "created_at"
    ])
    for lead in items:
        ai = lead.ai_classification
        writer.writerow([
            lead.id, lead.company_name, lead.contact_name, lead.designation,
            lead.email, lead.phone, lead.website, lead.country, lead.state,
            lead.city, lead.category, lead.source_url, lead.email_status,
            ai.classification if ai else "",
            ai.relevance_score if ai else "",
            str(lead.created_at)[:10],
        ])

    output.seek(0)
    return StreamingResponse(
        io.BytesIO(output.getvalue().encode()),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=leads_export.csv"},
    )
