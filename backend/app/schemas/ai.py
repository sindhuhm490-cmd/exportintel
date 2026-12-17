from pydantic import BaseModel
from datetime import datetime
from typing import Optional, List


class ClassifyRequest(BaseModel):
    product_name: str
    exporting_country: Optional[str] = "India"


class BulkClassifyRequest(BaseModel):
    lead_ids: List[int]
    product_name: str
    exporting_country: Optional[str] = "India"


class ClassificationResult(BaseModel):
    lead_id: int
    classification: str
    buyer_category: Optional[str] = None
    relevance_score: Optional[float] = None
    explanation: Optional[str] = None
    classified_at: datetime

    class Config:
        from_attributes = True
