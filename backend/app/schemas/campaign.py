from pydantic import BaseModel
from datetime import datetime
from typing import Optional, List


class CampaignCreate(BaseModel):
    campaign_name: str
    subject: str
    email_body: str
    product_name: Optional[str] = None
    lead_ids: List[int]


class CampaignOut(BaseModel):
    id: int
    campaign_name: str
    subject: str
    email_body: str
    attachment_path: Optional[str] = None
    product_name: Optional[str] = None
    status: str
    total_recipients: int
    sent_count: int
    failed_count: int
    created_at: datetime
    sent_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class EmailLogOut(BaseModel):
    id: int
    campaign_id: int
    lead_id: int
    recipient_email: str
    status: str
    error_message: Optional[str] = None
    sent_at: Optional[datetime] = None
    created_at: datetime

    class Config:
        from_attributes = True


class CampaignSendRequest(BaseModel):
    confirmed: bool = False
