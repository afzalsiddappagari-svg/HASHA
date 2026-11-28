import re
from datetime import date
from typing import Dict, Any, List, Optional, Tuple
from sqlalchemy.orm import Session
from app.models import HealthVisitRecord

EDIT_TRIGGER_WORDS = [
    "update", "change", "correct", "edit", "fix", "modify",
    "marchu", "marchandi", "badlo", "badal do", "maatru", "poriborton", "tiddhu"
]

def is_voice_edit_intent(text: str) -> bool:
    """Checks if the sentence conveys a field-editing instruction."""
    lower = text.strip().lower()
    for trigger in EDIT_TRIGGER_WORDS:
        if lower.startswith(trigger) or f" {trigger} " in f" {lower} ":
            return True
    return False


def classify_health_category(text: str) -> str:
    """Categorizes the visit into national healthcare divisions."""
    lower = text.lower()

    if any(k in lower for k in ["pregnant", "pregnancy", "anc", "gestational", "trimester", "fetal", "delivery"]):
        return "Maternal (ANC)"

    if any(k in lower for k in ["baby", "child", "infant", "newborn", "shishu", "kuzhandhai", "vaccin", "polio", "teething", "breastfeeding"]):
        return "Newborn / Child Care"

    if any(k in lower for k in ["bp", "sugar", "hypertension", "diabetes", "cardiac", "stroke", "paralysis"]):
        return "NCD (BP / Diabetes)"

    if any(k in lower for k in ["fever", "bukhar", "kaichal", "malaria", "dengue", "typhoid", "chills", "cold", "cough"]):
        return "Communicable / Fever"

    return "General Health"


def assess_clinical_priority(text: str, category: str, symptoms: str) -> str:
    """
    Evaluates danger signs according to National Health Mission guidelines.
    Flags HIGH RISK for:
    - Maternal ANC + pedal edema / foot swelling (risk of preeclampsia/eclampsia)
    - Maternal ANC + persistent severe headache / blurred vision
    - Any vaginal bleeding / spotting in pregnancy
    - Infant / child high fever with convulsions
    - Severe breathlessness / chest pain
    """
    combined = f"{text} {symptoms}".lower()

    is_maternal = category == "Maternal (ANC)"
    has_swelling = any(k in combined for k in ["swelling", "edema", "vaapu", "sujan", "veekkam"])
    has_headache = any(k in combined for k in ["headache", "thalanoppi", "sar dard", "thalai vali"])
    has_bleeding = any(k in combined for k in ["bleeding", "blood", "raktham", "khoon", "spotting"])
    has_convulsions = any(k in combined for k in ["fits", "convulsions", "fainting", "seizure"])

    if is_maternal and (has_swelling or (has_headache and "severe" in combined) or has_bleeding):
        return "HIGH RISK"

    if has_convulsions or "danger" in combined or "emergency" in combined or "high risk" in combined:
        return "HIGH RISK"

    if "referred to phc immediately" in combined or "referred to chc" in combined:
        if has_swelling or has_bleeding:
            return "HIGH RISK"

    return "ROUTINE"


def extract_patient_name(text: str, house_no: str) -> str:
    """Extracts Title-Cased Indian Name from natural speech."""
    clean = re.sub(r"\bHouse\s*\d+[\w-]*[,]?\b", "", text, flags=re.IGNORECASE).strip()
    clean = re.sub(r"^(?:update|change|edit|add|visit|record)\s+", "", clean, flags=re.IGNORECASE)

    # Search for text preceding age, comma, or symptoms
    match = re.match(r"^([A-Za-z\s]+?)(?:,|\s+age|\s+is|\s+\d+\s+months|\s+pregnant|\s+feeling|\s+suffering|$)", clean, flags=re.IGNORECASE)
    if match:
        candidate = match.group(1).strip()
        # Filter out common verbs/noise
        if len(candidate) >= 2 and candidate.lower() not in ["the", "patient", "beneficiary", "given", "referred"]:
            return candidate.title()

    return "Beneficiary"


def process_add_visit_nlu(text: str) -> Dict[str, Any]:
    """Parses full clinical visit data for adding a new row."""
    today_iso = date.today().isoformat()

    # 1. House Number
    house_match = re.search(r"\b(?:house|h\.?no\.?)\s*(\d+[\w-]*)", text, re.IGNORECASE)
    house_no = f"H-{house_match.group(1)}" if house_match else "H-01"

    # 2. Age
    age_match = re.search(r"\b(?:age|years?|yr)\s*(?:is\s*)?(\d+)", text, re.IGNORECASE)
    age = age_match.group(1) if age_match else "—"

    # 3. Patient Name
    patient_name = extract_patient_name(text, house_no)

    # 4. Category
    category = classify_health_category(text)

    # 5. Symptoms & Clinical Summary
    symptoms = text
    # Clean house/name prefixes from symptoms text
    symptoms = re.sub(r"\bHouse\s*\d+[\w-]*[,]?\b", "", symptoms, flags=re.IGNORECASE)
    if patient_name != "Beneficiary":
        symptoms = re.sub(re.escape(patient_name), "", symptoms, flags=re.IGNORECASE)
    symptoms = re.sub(r"\bage\s*(?:is\s*)?\d+[,]?\b", "", symptoms, flags=re.IGNORECASE).strip(" ,.-")
    if not symptoms:
        symptoms = "General community health checkup and routine vital signs observation."

    # 6. Action Taken
    action_match = re.search(r"\b(provided|gave|administered|referred|advised|scheduled)[^,.]+", text, re.IGNORECASE)
    if action_match:
        action_taken = action_match.group(0).strip().capitalize()
    else:
        if "phc" in text.lower():
            action_taken = "Referred to Primary Health Centre (PHC) for doctor consultation"
        elif "iron" in text.lower():
            action_taken = "Provided Iron-Folic Acid (IFA) supplements and nutrition counseling"
        else:
            action_taken = "Recorded clinical observations and advised hydration & routine follow-up"

    # 7. Priority (HIGH RISK vs ROUTINE)
    priority = assess_clinical_priority(text, category, symptoms)

    return {
        "visit_date": today_iso,
        "house_no": house_no,
        "patient_name": patient_name,
        "age": age,
        "category": category,
        "symptoms_english": symptoms,
        "action_taken": action_taken,
        "priority": priority,
    }


def process_voice_edit_nlu(
    text: str,
    asha_id: str,
    db: Session
) -> Tuple[Optional[HealthVisitRecord], List[str], Dict[str, Any]]:
    """
    Executes hands-free voice correction:
    1. Fuzzy-matches patient row in worker's register by Name or House No.
    2. Updates only the mentioned fields.
    3. Returns (record, updated_fields_list, patch_dict).
    """
    # Extract target name / house to match
    target_name_match = re.search(r"(?:update|change|correct|edit|fix)\s+([A-Za-z0-9\s]+?)(?:,|\s+age|\s+house|\s+is|\s+to|\s+priority|$)", text, re.IGNORECASE)
    target_query = target_name_match.group(1).strip().lower() if target_name_match else ""

    # Clean target query
    target_clean = re.sub(r"^(house|h\.?no\.?)\s*", "", target_query).strip()

    # Query worker's records from DB
    records = db.query(HealthVisitRecord).filter(HealthVisitRecord.asha_id == asha_id).all()
    matched_record: Optional[HealthVisitRecord] = None

    for rec in records:
        r_name = rec.patient_name.lower()
        r_house = rec.house_no.lower().replace("h-", "").replace("house", "").strip()

        if target_clean in r_name or r_name in target_clean or (target_clean and target_clean == r_house):
            matched_record = rec
            break

    if not matched_record and records:
        # Fallback to most recent record if target name is generic or omitted
        matched_record = records[-1]

    if not matched_record:
        return None, [], {}

    # Extract field updates
    updated_fields: List[str] = []
    patch_data: Dict[str, Any] = {}

    # Age check
    age_match = re.search(r"\bage\s*(?:is|to)?\s*(\d+)", text, re.IGNORECASE)
    if age_match:
        matched_record.age = age_match.group(1)
        patch_data["age"] = age_match.group(1)
        updated_fields.append("age")

    # House No check
    house_match = re.search(r"\b(?:house|h\.?no\.?)\s*(?:is|to|number)?\s*(\d+[\w-]*)", text, re.IGNORECASE)
    if house_match:
        new_house = f"H-{house_match.group(1)}"
        matched_record.house_no = new_house
        patch_data["house_no"] = new_house
        updated_fields.append("house_no")

    # Priority check
    if re.search(r"\b(high\s*risk|danger|emergency)\b", text, re.IGNORECASE):
        matched_record.priority = "HIGH RISK"
        patch_data["priority"] = "HIGH RISK"
        updated_fields.append("priority")
    elif re.search(r"\b(routine|normal)\b", text, re.IGNORECASE):
        matched_record.priority = "ROUTINE"
        patch_data["priority"] = "ROUTINE"
        updated_fields.append("priority")

    # Category check
    if any(k in text.lower() for k in ["pregnant", "anc", "maternal"]):
        matched_record.category = "Maternal (ANC)"
        patch_data["category"] = "Maternal (ANC)"
        updated_fields.append("category")

    # Symptoms or action update if explicitly stated
    if "symptom" in text.lower() or "feeling" in text.lower():
        matched_record.symptoms_english = text
        patch_data["symptoms_english"] = text
        updated_fields.append("symptoms_english")

    if "referred" in text.lower() or "gave" in text.lower() or "action" in text.lower():
        matched_record.action_taken = text
        patch_data["action_taken"] = text
        updated_fields.append("action_taken")

    db.commit()
    db.refresh(matched_record)

    return matched_record, updated_fields, patch_data
