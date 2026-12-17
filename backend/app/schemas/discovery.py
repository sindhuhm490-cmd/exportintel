from pydantic import BaseModel
from datetime import datetime
from typing import Optional, List


class DiscoveryRequest(BaseModel):
    product_name: str
    exporting_country: str
    target_country: str
    buyer_category: Optional[str] = None
    target_city: Optional[str] = None
    search_keywords: Optional[str] = None


class DiscoveryHistoryOut(BaseModel):
    id: int
    product_name: str
    exporting_country: str
    target_country: str
    buyer_category: Optional[str] = None
    target_city: Optional[str] = None
    search_keywords: Optional[str] = None
    results_count: int
    created_at: datetime

    class Config:
        from_attributes = True


class DiscoveryResult(BaseModel):
    new_leads: int
    duplicate_leads: int
    total_found: int
    search_id: int
