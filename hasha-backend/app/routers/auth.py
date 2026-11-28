import hashlib
from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from jose import jwt

from app.config import settings
from app.database import get_db
from app.models import AshaWorker, HealthVisitRecord
from app.schemas import WorkerRegisterRequest, WorkerLoginRequest, WorkerProfileResponse

router = APIRouter(prefix="/api/auth", tags=["Authentication"])

def hash_pin(pin: str) -> str:
    """Standard SHA-256 pin hashing (pure python, zero external binary dependency)."""
    return hashlib.sha256(pin.strip().encode("utf-8")).hexdigest()

def create_access_token(data: dict) -> str:
    to_encode = data.copy()
    expire = datetime.utcnow() + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, settings.JWT_SECRET_KEY, algorithm=settings.JWT_ALGORITHM)


@router.post("/register", response_model=WorkerProfileResponse, status_code=status.HTTP_201_CREATED)
def register_asha_worker(payload: WorkerRegisterRequest, db: Session = Depends(get_db)):
    """Registers a new frontline ASHA worker with state, district, ward/PHC, and 4-digit PIN."""
    asha_id_clean = payload.asha_id.strip().upper()
    
    existing = db.query(AshaWorker).filter(AshaWorker.asha_id == asha_id_clean).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"ASHA Worker with ID '{asha_id_clean}' is already registered."
        )

    new_worker = AshaWorker(
        asha_id=asha_id_clean,
        full_name=payload.full_name.strip(),
        state=payload.state or "Andhra Pradesh",
        district=payload.district or "Tirupati",
        ward_phc=payload.ward_phc or "Ward 4, Tirupati Rural PHC",
        pin_hash=hash_pin(payload.pin),
        created_at=datetime.utcnow()
    )
    db.add(new_worker)
    db.commit()
    db.refresh(new_worker)

    token = create_access_token({"sub": new_worker.asha_id, "name": new_worker.full_name})

    return WorkerProfileResponse(
        id=new_worker.id,
        asha_id=new_worker.asha_id,
        full_name=new_worker.full_name,
        state=new_worker.state,
        district=new_worker.district,
        ward_phc=new_worker.ward_phc,
        token=token
    )


@router.post("/login", response_model=WorkerProfileResponse)
def login_asha_worker(payload: WorkerLoginRequest, db: Session = Depends(get_db)):
    """Authenticates frontline ASHA worker via ASHA ID and 4-digit PIN."""
    asha_id_clean = payload.asha_id.strip().upper()
    worker = db.query(AshaWorker).filter(AshaWorker.asha_id == asha_id_clean).first()

    if not worker or worker.pin_hash != hash_pin(payload.pin):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid ASHA Worker ID or 4-Digit Security PIN."
        )

    token = create_access_token({"sub": worker.asha_id, "name": worker.full_name})

    return WorkerProfileResponse(
        id=worker.id,
        asha_id=worker.asha_id,
        full_name=worker.full_name,
        state=worker.state,
        district=worker.district,
        ward_phc=worker.ward_phc,
        token=token
    )


@router.post("/demo-login", response_model=WorkerProfileResponse)
def demo_login_for_evaluators(db: Session = Depends(get_db)):
    """
    1-Click Instant Evaluation Login:
    Returns the pre-seeded ASHA Worker profile (Padma Rani • ASHA-1042 • Ward 4)
    along with active starter records so evaluators can test immediately in 1 second.
    """
    demo_id = "ASHA-1042"
    worker = db.query(AshaWorker).filter(AshaWorker.asha_id == demo_id).first()

    if not worker:
        # Create demo worker if not already seeded
        worker = AshaWorker(
            asha_id=demo_id,
            full_name="Padma Rani",
            state="Andhra Pradesh",
            district="Tirupati",
            ward_phc="Ward 4, Tirupati Rural PHC",
            pin_hash=hash_pin("1042"),
            created_at=datetime.utcnow()
        )
        db.add(worker)
        db.commit()
        db.refresh(worker)

    token = create_access_token({"sub": worker.asha_id, "name": worker.full_name})

    return WorkerProfileResponse(
        id=worker.id,
        asha_id=worker.asha_id,
        full_name=worker.full_name,
        state=worker.state,
        district=worker.district,
        ward_phc=worker.ward_phc,
        token=token
    )
