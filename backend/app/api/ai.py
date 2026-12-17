from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.core.deps import get_current_user
from app.models.user import User
from app.schemas.ai import ClassifyRequest, BulkClassifyRequest
from app.services.gemini_service import classify_lead, classify_leads_bulk

router = APIRouter(prefix="/api/ai", tags=["AI Classification"])


@router.post("/classify/{lead_id}")
def classify_single(
    lead_id: int,
    payload: ClassifyRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = classify_lead(db, lead_id, payload.product_name, payload.exporting_country)
    if "error" in result:
        raise HTTPException(status_code=404, detail=result["error"])
    return result


@router.post("/classify-bulk")
def classify_bulk(
    payload: BulkClassifyRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if len(payload.lead_ids) > 50:
        raise HTTPException(status_code=400, detail="Bulk classification limited to 50 leads at once to respect API rate limits")
    results = classify_leads_bulk(db, payload.lead_ids, payload.product_name, payload.exporting_country)
    return {"results": results, "total": len(results)}
