from datetime import datetime
from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from app.database import Base

class AshaWorker(Base):
    __tablename__ = "asha_workers"

    id = Column(Integer, primary_key=True, index=True)
    asha_id = Column(String(50), unique=True, index=True, nullable=False)
    full_name = Column(String(100), nullable=False)
    state = Column(String(100), default="Andhra Pradesh")
    district = Column(String(100), default="Tirupati")
    ward_phc = Column(String(150), default="Ward 4, Tirupati Rural PHC")
    pin_hash = Column(String(255), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    visits = relationship("HealthVisitRecord", back_populates="worker", cascade="all, delete-orphan")


class HealthVisitRecord(Base):
    __tablename__ = "health_visit_records"

    id = Column(Integer, primary_key=True, index=True)
    worker_id = Column(Integer, ForeignKey("asha_workers.id", ondelete="CASCADE"), nullable=True)
    asha_id = Column(String(50), index=True, nullable=False)

    visit_date = Column(String(20), nullable=False)
    house_no = Column(String(50), nullable=False, default="H-01")
    patient_name = Column(String(100), index=True, nullable=False)
    age = Column(String(20), default="—")
    category = Column(String(50), default="General Health")
    symptoms_english = Column(Text, nullable=False)
    action_taken = Column(Text, nullable=False)
    priority = Column(String(20), default="ROUTINE")  # HIGH RISK or ROUTINE

    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    worker = relationship("AshaWorker", back_populates="visits")
