from fastapi import APIRouter, Depends, UploadFile, File, Form, HTTPException, status
from sqlalchemy.orm import Session
from typing import Optional

from app.database import get_db
from app.models import HealthVisitRecord, AshaWorker
from app.schemas import VoiceProcessResponse, VoiceTextProcessRequest, HealthRecordResponse
from app.services.indic_asr_service import (
    transcribe_and_translate_to_english,
    normalize_pan_india_text,
    detect_indic_language_and_script
)
from app.services.clinical_nlu import (
    is_voice_edit_intent,
    process_add_visit_nlu,
    process_voice_edit_nlu
)

router = APIRouter(prefix="/api/voice", tags=["Voice Processing"])


@router.post("/process-audio", response_model=VoiceProcessResponse)
async def process_voice_audio(
    file: UploadFile = File(...),
    asha_id: str = Form("ASHA-1042"),
    db: Session = Depends(get_db)
):
    """
    Accepts raw audio in any of India's 22 scheduled languages + Indian English,
    runs the 3-Tier Pan-India ASR engine with auto-translation to English,
    and executes Dual-Intent structuring (ADD_VISIT or hands-free VOICE_EDIT).
    """
    audio_bytes = await file.read()
    if not audio_bytes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Empty audio file received."
        )

    # 1. 3-Tier ASR + Auto-Translation to English
    asr_result = await transcribe_and_translate_to_english(
        audio_bytes=audio_bytes,
        filename=file.filename or "voice_recording.webm",
        mime_type=file.content_type or "audio/webm"
    )

    english_transcript = asr_result["english_transcript"]
    raw_transcript = asr_result["raw_transcript"]
    detected_lang = asr_result["detected_language"]
    tier_used = asr_result["tier_used"]

    # 2. Dual-Intent Classification
    if is_voice_edit_intent(english_transcript) or is_voice_edit_intent(raw_transcript):
        # Intent A: VOICE_EDIT (Hands-free correction)
        updated_rec, updated_fields, _ = process_voice_edit_nlu(
            text=english_transcript,
            asha_id=asha_id,
            db=db
        )

        if not updated_rec:
            # If no existing patient row was found to update
            return VoiceProcessResponse(
                intent="VOICE_EDIT",
                detected_language=detected_lang,
                raw_transcript=raw_transcript,
                english_transcript=english_transcript,
                record=None,
                updated_fields=[],
                engine_tier=tier_used,
                message="Voice-Edit command detected, but no matching beneficiary was found in your register to update."
            )

        return VoiceProcessResponse(
            intent="VOICE_EDIT",
            detected_language=detected_lang,
            raw_transcript=raw_transcript,
            english_transcript=english_transcript,
            record=HealthRecordResponse.from_orm(updated_rec),
            updated_fields=updated_fields,
            engine_tier=tier_used,
            message=f"Successfully updated {updated_rec.patient_name} via voice. Updated cells: {', '.join(updated_fields)}."
        )

    # Intent B: ADD_VISIT (New field visit extraction)
    visit_data = process_add_visit_nlu(english_transcript)

    # Find worker ID if present
    worker = db.query(AshaWorker).filter(AshaWorker.asha_id == asha_id).first()
    worker_id = worker.id if worker else None

    new_record = HealthVisitRecord(
        worker_id=worker_id,
        asha_id=asha_id,
        visit_date=visit_data["visit_date"],
        house_no=visit_data["house_no"],
        patient_name=visit_data["patient_name"],
        age=str(visit_data["age"]),
        category=visit_data["category"],
        symptoms_english=visit_data["symptoms_english"],
        action_taken=visit_data["action_taken"],
        priority=visit_data["priority"]
    )

    db.add(new_record)
    db.commit()
    db.refresh(new_record)

    is_high_risk = new_record.priority == "HIGH RISK"
    msg = f"New visit logged for {new_record.patient_name} ({new_record.house_no})"
    if is_high_risk:
        msg += " • 🚨 FLAGGED HIGH RISK (Emergency referral noted)"

    return VoiceProcessResponse(
        intent="ADD_VISIT",
        detected_language=detected_lang,
        raw_transcript=raw_transcript,
        english_transcript=english_transcript,
        record=HealthRecordResponse.from_orm(new_record),
        updated_fields=[],
        engine_tier=tier_used,
        message=msg
    )


@router.post("/process-text", response_model=VoiceProcessResponse)
async def process_voice_text(
    payload: VoiceTextProcessRequest,
    db: Session = Depends(get_db)
):
    """
    Accepts text directly from Web Speech API, Wispr Flow, or 1-tap demo chips,
    runs Pan-India multi-script normalization, and executes ADD_VISIT or VOICE_EDIT.
    """
    input_text = payload.text.strip()
    norm = normalize_pan_india_text(input_text)

    english_transcript = norm["normalized_english"]
    raw_transcript = input_text
    detected_lang = norm["detected_language"]
    tier_used = "Tier 3: Built-in Pan-India Lexical & Unicode Script Normalizer"

    if is_voice_edit_intent(english_transcript) or is_voice_edit_intent(raw_transcript):
        # Intent A: VOICE_EDIT
        updated_rec, updated_fields, _ = process_voice_edit_nlu(
            text=english_transcript,
            asha_id=payload.asha_id,
            db=db
        )

        if not updated_rec:
            return VoiceProcessResponse(
                intent="VOICE_EDIT",
                detected_language=detected_lang,
                raw_transcript=raw_transcript,
                english_transcript=english_transcript,
                record=None,
                updated_fields=[],
                engine_tier=tier_used,
                message="Voice-Edit command detected, but no matching record was found."
            )

        return VoiceProcessResponse(
            intent="VOICE_EDIT",
            detected_language=detected_lang,
            raw_transcript=raw_transcript,
            english_transcript=english_transcript,
            record=HealthRecordResponse.from_orm(updated_rec),
            updated_fields=updated_fields,
            engine_tier=tier_used,
            message=f"Voice edit applied for {updated_rec.patient_name}. Updated: {', '.join(updated_fields)}."
        )

    # Intent B: ADD_VISIT
    visit_data = process_add_visit_nlu(english_transcript)
    worker = db.query(AshaWorker).filter(AshaWorker.asha_id == payload.asha_id).first()
    worker_id = worker.id if worker else None

    new_record = HealthVisitRecord(
        worker_id=worker_id,
        asha_id=payload.asha_id,
        visit_date=visit_data["visit_date"],
        house_no=visit_data["house_no"],
        patient_name=visit_data["patient_name"],
        age=str(visit_data["age"]),
        category=visit_data["category"],
        symptoms_english=visit_data["symptoms_english"],
        action_taken=visit_data["action_taken"],
        priority=visit_data["priority"]
    )

    db.add(new_record)
    db.commit()
    db.refresh(new_record)

    is_high_risk = new_record.priority == "HIGH RISK"
    msg = f"Added {new_record.patient_name} ({new_record.house_no})"
    if is_high_risk:
        msg += " • 🚨 FLAGGED HIGH RISK"

    return VoiceProcessResponse(
        intent="ADD_VISIT",
        detected_language=detected_lang,
        raw_transcript=raw_transcript,
        english_transcript=english_transcript,
        record=HealthRecordResponse.from_orm(new_record),
        updated_fields=[],
        engine_tier=tier_used,
        message=msg
    )
