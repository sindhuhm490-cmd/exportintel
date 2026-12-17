from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from app.database.session import get_db
from app.core.deps import get_current_user
from app.models.user import User
from app.services.email_validation_service import validate_lead_email, validate_leads_bulk

router = APIRouter(prefix="/api/leads", tags=["Email Validation"])


@router.post("/{lead_id}/validate")
def validate_single(
    lead_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = validate_lead_email(db, lead_id)
    if "error" in result:
        raise HTTPException(status_code=404, detail=result["error"])
    return result


@router.post("/validate-bulk")
def validate_bulk(
    lead_ids: List[int],
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    results = validate_leads_bulk(db, lead_ids)
    return {"results": results, "total": len(results)}
