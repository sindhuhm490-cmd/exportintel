from sqlalchemy import Column, Integer, String, DateTime, Boolean
from sqlalchemy.orm import relationship
from datetime import datetime
from app.database.session import Base


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    email = Column(String(255), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    is_active = Column(Boolean, default=True)
    gmail_access_token = Column(String(2048), nullable=True)
    gmail_refresh_token = Column(String(2048), nullable=True)
    gmail_token_expiry = Column(DateTime, nullable=True)
    gmail_email = Column(String(255), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    searches = relationship("Search", back_populates="user", cascade="all, delete-orphan")
    campaigns = relationship("Campaign", back_populates="user", cascade="all, delete-orphan")
