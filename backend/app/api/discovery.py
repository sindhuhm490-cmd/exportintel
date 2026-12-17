from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from app.database.session import get_db
from app.core.deps import get_current_user
from app.models.user import User
from app.models.search import Search
from app.schemas.discovery import DiscoveryRequest, DiscoveryHistoryOut, DiscoveryResult
from app.services.discovery_service import run_discovery

router = APIRouter(prefix="/api/discovery", tags=["Buyer Discovery"])


@router.post("/search")
async def search_buyers(
    payload: DiscoveryRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await run_discovery(
        db=db,
        user_id=current_user.id,
        product_name=payload.product_name,
        exporting_country=payload.exporting_country,
        target_country=payload.target_country,
        buyer_category=payload.buyer_category,
        target_city=payload.target_city,
        search_keywords=payload.search_keywords,
    )
    return result


@router.get("/history", response_model=List[DiscoveryHistoryOut])
def get_history(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    searches = (
        db.query(Search)
        .filter(Search.user_id == current_user.id)
        .order_by(Search.created_at.desc())
        .limit(50)
        .all()
    )
    return searches
