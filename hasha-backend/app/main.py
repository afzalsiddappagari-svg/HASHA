import hashlib
from contextlib import asynccontextmanager
from datetime import datetime, date
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.database import engine, Base, SessionLocal
from app.models import AshaWorker, HealthVisitRecord
from app.routers import auth, voice, register
from app.schemas import HealthCheckResponse


def seed_initial_data():
    """Seeds demo worker and starter records on boot for instant zero-key evaluation."""
    db = SessionLocal()
    try:
        demo_id = "ASHA-1042"
        worker = db.query(AshaWorker).filter(AshaWorker.asha_id == demo_id).first()

        if not worker:
            worker = AshaWorker(
                asha_id=demo_id,
                full_name="Padma Rani",
                state="Andhra Pradesh",
                district="Tirupati",
                ward_phc="Ward 4, Tirupati Rural PHC",
                pin_hash=hashlib.sha256("1042".encode()).hexdigest(),
                created_at=datetime.utcnow()
            )
            db.add(worker)
            db.commit()
            db.refresh(worker)

            # Seed realistic Pan-India clinical field records
            today_str = date.today().isoformat()
            starter_records = [
                HealthVisitRecord(
                    worker_id=worker.id,
                    asha_id=demo_id,
                    visit_date=today_str,
                    house_no="H-31",
                    patient_name="Anitha",
                    age="24",
                    category="Maternal (ANC)",
                    symptoms_english="8 months pregnant, pedal edema (kaallu vaapu / severe foot swelling) & elevated BP",
                    action_taken="Referred to Primary Health Centre (PHC) immediately for preeclampsia evaluation",
                    priority="HIGH RISK"
                ),
                HealthVisitRecord(
                    worker_id=worker.id,
                    asha_id=demo_id,
                    visit_date=today_str,
                    house_no="H-19",
                    patient_name="Sunita Devi",
                    age="25",
                    category="Maternal (ANC)",
                    symptoms_english="6 months pregnant, mild dizziness and fatigue, pale conjunctiva",
                    action_taken="Provided Iron-Folic Acid tablets (IFA) & dietary counseling",
                    priority="ROUTINE"
                ),
                HealthVisitRecord(
                    worker_id=worker.id,
                    asha_id=demo_id,
                    visit_date=today_str,
                    house_no="H-18",
                    patient_name="Kavitha",
                    age="28",
                    category="Maternal (ANC)",
                    symptoms_english="4 months pregnant ANC routine check, no warning symptoms, fetal heart regular",
                    action_taken="Supplied Calcium & Folic Acid tablets, recorded BP 118/76",
                    priority="ROUTINE"
                ),
                HealthVisitRecord(
                    worker_id=worker.id,
                    asha_id=demo_id,
                    visit_date=today_str,
                    house_no="H-42",
                    patient_name="Ramesh Kumar",
                    age="58",
                    category="NCD (BP / Diabetes)",
                    symptoms_english="Hypertension & Type-2 diabetes follow-up, occasional morning dizziness",
                    action_taken="Monitored BP (142/88), advised low-sodium diet and daily walking",
                    priority="ROUTINE"
                ),
                HealthVisitRecord(
                    worker_id=worker.id,
                    asha_id=demo_id,
                    visit_date=today_str,
                    house_no="H-07",
                    patient_name="Baby Aarav",
                    age="1",
                    category="Newborn / Child Care",
                    symptoms_english="Mild fever (99.8°F), teething restlessness, mild loose watery stools",
                    action_taken="Administered Zinc syrup & distributed 2 ORS sachets with usage instructions",
                    priority="ROUTINE"
                )
            ]
            db.add_all(starter_records)
            db.commit()
            print(">> [Database] Successfully seeded initial demo records for ASHA-1042.")
    finally:
        db.close()


# Auto-initialize database tables and seed data immediately on module load
Base.metadata.create_all(bind=engine)
seed_initial_data()

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: Ensure tables exist & seed demo records
    Base.metadata.create_all(bind=engine)
    seed_initial_data()
    print(f">> [HASHA Server Started] Active Engine: {settings.active_asr_tier}")
    yield

    # Shutdown logic if needed


app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description=settings.DESCRIPTION,
    lifespan=lifespan
)

# Enable CORS for Web and Mobile Android Expo Origins
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register Routers
app.include_router(auth.router)
app.include_router(voice.router)
app.include_router(register.router)


@app.get("/", tags=["Health Check"])
def root():
    return {
        "project": "HASHA (Health Assistant for Social Health Activists)",
        "tagline": "Nationwide Voice-First Field Register • 22 Scheduled Indian Languages",
        "docs_url": "/docs",
        "active_asr_tier": settings.active_asr_tier,
        "status": "healthy"
    }


@app.get("/health", response_model=HealthCheckResponse, tags=["Health Check"])
def health_check():
    return HealthCheckResponse(
        status="healthy",
        active_asr_tier=settings.active_asr_tier,
        sarvam_configured=bool(settings.SARVAM_API_KEY),
        openai_configured=bool(settings.OPENAI_API_KEY),
        version=settings.VERSION
    )
