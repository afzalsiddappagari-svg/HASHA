from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, Field

# --- Auth Schemas ---
class WorkerRegisterRequest(BaseModel):
    full_name: str = Field(..., min_length=2, example="Padma Rani")
    asha_id: str = Field(..., min_length=3, example="ASHA-1042")
    state: Optional[str] = Field("Andhra Pradesh", example="Andhra Pradesh")
    district: Optional[str] = Field("Tirupati", example="Tirupati")
    ward_phc: Optional[str] = Field("Ward 4, Tirupati Rural PHC", example="Ward 4, Tirupati Rural PHC")
    pin: str = Field(..., min_length=4, max_length=6, example="1042")

class WorkerLoginRequest(BaseModel):
    asha_id: str = Field(..., example="ASHA-1042")
    pin: str = Field(..., example="1042")

class WorkerProfileResponse(BaseModel):
    id: int
    asha_id: str
    full_name: str
    state: str
    district: str
    ward_phc: str
    token: str

    class Config:
        from_attributes = True


# --- Health Visit Record Schemas ---
class HealthRecordBase(BaseModel):
    visit_date: str = Field(..., example="2026-11-28")
    house_no: str = Field(..., example="H-31")
    patient_name: str = Field(..., example="Anitha")
    age: str = Field(..., example="24")
    category: str = Field(..., example="Maternal (ANC)")
    symptoms_english: str = Field(..., example="8 months pregnant, pedal edema (kaallu vaapu / severe foot swelling)")
    action_taken: str = Field(..., example="Referred to Primary Health Centre (PHC) immediately")
    priority: str = Field(..., example="HIGH RISK")

class HealthRecordCreate(HealthRecordBase):
    asha_id: str

class HealthRecordUpdate(BaseModel):
    visit_date: Optional[str] = None
    house_no: Optional[str] = None
    patient_name: Optional[str] = None
    age: Optional[str] = None
    category: Optional[str] = None
    symptoms_english: Optional[str] = None
    action_taken: Optional[str] = None
    priority: Optional[str] = None

class HealthRecordResponse(HealthRecordBase):
    id: int
    asha_id: str
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


# --- Voice Processing Schemas ---
class VoiceTextProcessRequest(BaseModel):
    asha_id: str = Field(default="ASHA-1042", example="ASHA-1042")
    text: str = Field(..., min_length=2, example="Inti number 31, Anitha, vayasu 24, 8 nelala garbhini, kaallu vaapu, referred to PHC")

class VoiceProcessResponse(BaseModel):
    intent: str = Field(..., example="ADD_VISIT") # ADD_VISIT or VOICE_EDIT
    detected_language: str = Field(..., example="Telugu + English")
    raw_transcript: str
    english_transcript: str
    record: Optional[HealthRecordResponse] = None
    updated_fields: List[str] = Field(default_factory=list, example=["age", "house_no"])
    engine_tier: str = Field(..., example="Tier 3: Pan-India Unicode Script & Lexical Normalizer")
    message: str


# --- Health Check Schema ---
class HealthCheckResponse(BaseModel):
    status: str
    active_asr_tier: str
    sarvam_configured: bool
    openai_configured: bool
    version: str
