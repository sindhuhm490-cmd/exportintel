from pydantic import BaseModel, EmailStr
from datetime import datetime
from typing import Optional


class LeadCreate(BaseModel):
    company_name: str
    contact_name: Optional[str] = None
    designation: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    website: Optional[str] = None
    country: Optional[str] = None
    state: Optional[str] = None
    city: Optional[str] = None
    category: Optional[str] = None
    source_url: Optional[str] = None


class LeadUpdate(BaseModel):
    company_name: Optional[str] = None
    contact_name: Optional[str] = None
    designation: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    website: Optional[str] = None
    country: Optional[str] = None
    state: Optional[str] = None
    city: Optional[str] = None
    category: Optional[str] = None
    source_url: Optional[str] = None


class AIClassificationOut(BaseModel):
    id: int
    classification: str
    buyer_category: Optional[str] = None
    relevance_score: Optional[float] = None
    explanation: Optional[str] = None
    classified_at: datetime

    class Config:
        from_attributes = True


class LeadOut(BaseModel):
    id: int
    company_name: str
    contact_name: Optional[str] = None
    designation: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    website: Optional[str] = None
    country: Optional[str] = None
    state: Optional[str] = None
    city: Optional[str] = None
    category: Optional[str] = None
    source_url: Optional[str] = None
    email_status: str
    email_validated_at: Optional[datetime] = None
    is_unsubscribed: str
    created_at: datetime
    updated_at: datetime
    ai_classification: Optional[AIClassificationOut] = None

    class Config:
        from_attributes = True


class LeadListResponse(BaseModel):
    items: list[LeadOut]
    total: int
    page: int
    size: int
    pages: int
