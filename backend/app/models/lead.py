from sqlalchemy import Column, Integer, String, DateTime, Text, Float, ForeignKey
from sqlalchemy.orm import relationship
from datetime import datetime
from app.database.session import Base


class Lead(Base):
    __tablename__ = "leads"

    id = Column(Integer, primary_key=True, index=True)
    company_name = Column(String(255), nullable=False, index=True)
    contact_name = Column(String(255), nullable=True)
    designation = Column(String(255), nullable=True)
    email = Column(String(255), nullable=True, index=True)
    phone = Column(String(100), nullable=True)
    website = Column(String(500), nullable=True)
    country = Column(String(100), nullable=True, index=True)
    state = Column(String(100), nullable=True)
    city = Column(String(100), nullable=True)
    category = Column(String(255), nullable=True, index=True)
    source_url = Column(Text, nullable=True)

    # Email validation
    email_status = Column(String(50), default="unknown")  # valid, invalid, unknown
    email_validated_at = Column(DateTime, nullable=True)

    # Dedup helpers
    normalized_company_name = Column(String(255), nullable=True, index=True)
    domain = Column(String(255), nullable=True, index=True)

    # Source
    search_id = Column(Integer, ForeignKey("searches.id"), nullable=True)

    # Unsubscribe
    is_unsubscribed = Column(String(10), default="no")

    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    ai_classification = relationship("AIClassification", back_populates="lead", uselist=False, cascade="all, delete-orphan")
    email_logs = relationship("EmailLog", back_populates="lead", cascade="all, delete-orphan")
