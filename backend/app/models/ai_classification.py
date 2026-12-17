from sqlalchemy import Column, Integer, String, DateTime, Float, ForeignKey, Text
from sqlalchemy.orm import relationship
from datetime import datetime
from app.database.session import Base


class AIClassification(Base):
    __tablename__ = "ai_classifications"

    id = Column(Integer, primary_key=True, index=True)
    lead_id = Column(Integer, ForeignKey("leads.id"), nullable=False, unique=True)
    classification = Column(String(100), nullable=False)  # Business Buyer, Individual Buyer, Irrelevant, Needs Review
    buyer_category = Column(String(255), nullable=True)
    relevance_score = Column(Float, nullable=True)  # 0-100
    explanation = Column(Text, nullable=True)
    classified_at = Column(DateTime, default=datetime.utcnow)

    lead = relationship("Lead", back_populates="ai_classification")
