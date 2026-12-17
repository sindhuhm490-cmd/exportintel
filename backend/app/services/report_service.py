from sqlalchemy.orm import Session
from sqlalchemy import func
from app.models.lead import Lead
from app.models.ai_classification import AIClassification
from app.models.campaign import Campaign
from app.models.email_log import EmailLog
from app.models.search import Search


def get_overview(db: Session) -> dict:
    total_leads = db.query(Lead).count()
    valid_emails = db.query(Lead).filter(Lead.email_status == "valid").count()
    invalid_emails = db.query(Lead).filter(Lead.email_status == "invalid").count()
    unknown_emails = db.query(Lead).filter(Lead.email_status == "unknown").count()

    business_buyers = db.query(AIClassification).filter(
        AIClassification.classification == "Business Buyer"
    ).count()
    individual_buyers = db.query(AIClassification).filter(
        AIClassification.classification == "Individual Buyer"
    ).count()

    emails_sent = db.query(EmailLog).filter(EmailLog.status == "sent").count()
    emails_failed = db.query(EmailLog).filter(EmailLog.status == "failed").count()
    total_campaigns = db.query(Campaign).count()

    return {
        "total_leads": total_leads,
        "valid_emails": valid_emails,
        "invalid_emails": invalid_emails,
        "unknown_emails": unknown_emails,
        "business_buyers": business_buyers,
        "individual_buyers": individual_buyers,
        "emails_sent": emails_sent,
        "emails_failed": emails_failed,
        "total_campaigns": total_campaigns,
    }


def get_analytics(db: Session) -> dict:
    # Leads by country
    leads_by_country = (
        db.query(Lead.country, func.count(Lead.id).label("count"))
        .filter(Lead.country.isnot(None))
        .group_by(Lead.country)
        .order_by(func.count(Lead.id).desc())
        .limit(15)
        .all()
    )

    # Leads by category
    leads_by_category = (
        db.query(Lead.category, func.count(Lead.id).label("count"))
        .filter(Lead.category.isnot(None))
        .group_by(Lead.category)
        .order_by(func.count(Lead.id).desc())
        .limit(10)
        .all()
    )

    # Email status breakdown
    email_status_breakdown = (
        db.query(Lead.email_status, func.count(Lead.id).label("count"))
        .group_by(Lead.email_status)
        .all()
    )

    # AI classification breakdown
    classification_breakdown = (
        db.query(AIClassification.classification, func.count(AIClassification.id).label("count"))
        .group_by(AIClassification.classification)
        .all()
    )

    # Monthly lead discovery trend (last 12 months)
    monthly_leads = (
        db.query(
            func.date_trunc("month", Lead.created_at).label("month"),
            func.count(Lead.id).label("count"),
        )
        .group_by(func.date_trunc("month", Lead.created_at))
        .order_by(func.date_trunc("month", Lead.created_at))
        .limit(12)
        .all()
    )

    # Campaign performance
    campaign_stats = (
        db.query(
            Campaign.campaign_name,
            Campaign.sent_count,
            Campaign.failed_count,
            Campaign.total_recipients,
            Campaign.created_at,
        )
        .order_by(Campaign.created_at.desc())
        .limit(10)
        .all()
    )

    # High relevance leads count (score >= 70)
    high_relevance = db.query(AIClassification).filter(
        AIClassification.relevance_score >= 70
    ).count()

    return {
        "leads_by_country": [{"country": r[0], "count": r[1]} for r in leads_by_country],
        "leads_by_category": [{"category": r[0], "count": r[1]} for r in leads_by_category],
        "email_status_breakdown": [{"status": r[0], "count": r[1]} for r in email_status_breakdown],
        "classification_breakdown": [{"classification": r[0], "count": r[1]} for r in classification_breakdown],
        "monthly_leads": [
            {"month": str(r[0])[:7] if r[0] else None, "count": r[1]}
            for r in monthly_leads
        ],
        "campaign_stats": [
            {
                "name": r[0],
                "sent": r[1],
                "failed": r[2],
                "total": r[3],
                "date": str(r[4])[:10] if r[4] else None,
            }
            for r in campaign_stats
        ],
        "high_relevance_leads": high_relevance,
    }
