import os
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session
from typing import List
from app.database.session import get_db
from app.core.deps import get_current_user
from app.models.user import User
from app.models.campaign import Campaign
from app.models.lead import Lead
from app.schemas.campaign import CampaignCreate, CampaignOut, EmailLogOut, CampaignSendRequest
from app.services.gmail_service import send_campaign

router = APIRouter(prefix="/api/campaigns", tags=["Email Campaigns"])

UPLOAD_DIR = "uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)


@router.post("", response_model=CampaignOut, status_code=201)
def create_campaign(
    payload: CampaignCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    campaign = Campaign(
        user_id=current_user.id,
        campaign_name=payload.campaign_name,
        subject=payload.subject,
        email_body=payload.email_body,
        product_name=payload.product_name,
        total_recipients=len(payload.lead_ids),
        status="draft",
    )
    db.add(campaign)
    db.commit()
    db.refresh(campaign)

    # Store lead IDs mapping in a simple way using a JSON column or just save them externally
    # We use the email logs table to track which leads belong to this campaign
    from app.models.email_log import EmailLog
    for lead_id in payload.lead_ids:
        log = EmailLog(
            campaign_id=campaign.id,
            lead_id=lead_id,
            recipient_email="",  # Will be filled on send
            status="pending",
        )
        db.add(log)
    db.commit()
    db.refresh(campaign)
    return campaign


@router.get("", response_model=List[CampaignOut])
def list_campaigns(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return (
        db.query(Campaign)
        .filter(Campaign.user_id == current_user.id)
        .order_by(Campaign.created_at.desc())
        .all()
    )


@router.get("/{campaign_id}", response_model=CampaignOut)
def get_campaign(
    campaign_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    campaign = db.query(Campaign).filter(
        Campaign.id == campaign_id, Campaign.user_id == current_user.id
    ).first()
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")
    return campaign


@router.post("/{campaign_id}/attachment")
async def upload_attachment(
    campaign_id: int,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    campaign = db.query(Campaign).filter(
        Campaign.id == campaign_id, Campaign.user_id == current_user.id
    ).first()
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")

    # Only allow PDF
    if not file.filename.endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF attachments are supported")

    path = os.path.join(UPLOAD_DIR, f"campaign_{campaign_id}_{file.filename}")
    with open(path, "wb") as f:
        f.write(await file.read())

    campaign.attachment_path = path
    db.commit()
    return {"message": "Attachment uploaded", "path": path}


@router.post("/{campaign_id}/send")
def send_campaign_emails(
    campaign_id: int,
    payload: CampaignSendRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if not payload.confirmed:
        raise HTTPException(
            status_code=400,
            detail="You must confirm sending by setting confirmed=true. This action sends real emails."
        )

    campaign = db.query(Campaign).filter(
        Campaign.id == campaign_id, Campaign.user_id == current_user.id
    ).first()
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")

    if campaign.status == "completed":
        raise HTTPException(status_code=400, detail="Campaign already sent")

    # Get pending lead IDs from logs
    from app.models.email_log import EmailLog
    pending_logs = db.query(EmailLog).filter(
        EmailLog.campaign_id == campaign_id,
        EmailLog.status == "pending",
    ).all()

    lead_ids = [log.lead_id for log in pending_logs]

    if not lead_ids:
        raise HTTPException(status_code=400, detail="No recipients found for this campaign")

    campaign.status = "sending"
    db.commit()

    result = send_campaign(db, campaign, current_user, lead_ids)

    if "error" in result:
        campaign.status = "failed"
        db.commit()
        raise HTTPException(status_code=500, detail=result["error"])

    return result


@router.get("/{campaign_id}/logs", response_model=List[EmailLogOut])
def get_logs(
    campaign_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    campaign = db.query(Campaign).filter(
        Campaign.id == campaign_id, Campaign.user_id == current_user.id
    ).first()
    if not campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")

    from app.models.email_log import EmailLog
    return db.query(EmailLog).filter(EmailLog.campaign_id == campaign_id).all()
