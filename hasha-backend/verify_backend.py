import sys
from fastapi.testclient import TestClient
from app.main import app

def test_backend_end_to_end():
    with TestClient(app) as client:
        print(">> Testing 1: Root & Health Check...")
    resp = client.get("/")
    assert resp.status_code == 200, f"Root failed: {resp.text}"
    print("   Root response:", resp.json())

    resp = client.get("/health")
    assert resp.status_code == 200, f"Health check failed: {resp.text}"
    health = resp.json()
    print("   Health response:", health)
    assert health["status"] == "healthy"

    print("\n>> Testing 2: Demo Login (/api/auth/demo-login)...")
    resp = client.post("/api/auth/demo-login")
    assert resp.status_code == 200, f"Demo login failed: {resp.text}"
    demo_worker = resp.json()
    print("   Logged in worker:", demo_worker["full_name"], "ID:", demo_worker["asha_id"])
    assert demo_worker["asha_id"] == "ASHA-1042"

    print("\n>> Testing 3: Fetch Field Register (/api/register/ASHA-1042)...")
    resp = client.get("/api/register/ASHA-1042")
    assert resp.status_code == 200, f"Get register failed: {resp.text}"
    records = resp.json()
    print(f"   Initial records in database: {len(records)} visits.")
    assert len(records) >= 2, "Expected seeded records in DB"

    print("\n>> Testing 4: Voice Processing - Add Visit (/api/voice/process-text)...")
    add_payload = {
        "asha_id": "ASHA-1042",
        "text": "Inti number 31, Anitha, vayasu 24, 8 nelala garbhini, kaallu vaapu, referred to PHC"
    }
    resp = client.post("/api/voice/process-text", json=add_payload)
    assert resp.status_code == 200, f"Add visit voice failed: {resp.text}"
    add_result = resp.json()
    print("   Intent:", add_result["intent"])
    print("   Detected Language:", add_result["detected_language"])
    print("   English Transcript:", add_result["english_transcript"])
    print("   Record:", add_result["record"]["patient_name"], "House:", add_result["record"]["house_no"], "Priority:", add_result["record"]["priority"])
    assert add_result["intent"] == "ADD_VISIT"
    assert add_result["record"]["priority"] == "HIGH RISK"

    print("\n>> Testing 5: Voice Processing - Hands-Free Voice Edit (/api/voice/process-text)...")
    edit_payload = {
        "asha_id": "ASHA-1042",
        "text": "Update Kavitha, age is 29 and house number 24"
    }
    resp = client.post("/api/voice/process-text", json=edit_payload)
    assert resp.status_code == 200, f"Voice edit failed: {resp.text}"
    edit_result = resp.json()
    print("   Intent:", edit_result["intent"])
    print("   Updated Fields:", edit_result["updated_fields"])
    print("   Updated Record:", edit_result["record"]["patient_name"], "New Age:", edit_result["record"]["age"], "New House:", edit_result["record"]["house_no"])
    assert edit_result["intent"] == "VOICE_EDIT"
    assert "age" in edit_result["updated_fields"]
    assert "house_no" in edit_result["updated_fields"]
    assert edit_result["record"]["age"] == "29"

    print("\n>> Testing 6: Manual Tap-To-Edit Cell Patch (/api/register/row/{id})...")
    row_id = edit_result["record"]["id"]
    patch_payload = {"action_taken": "Provided 30 iron tablets & scheduled checkup"}
    resp = client.patch(f"/api/register/row/{row_id}", json=patch_payload)
    assert resp.status_code == 200, f"Patch failed: {resp.text}"
    patched_rec = resp.json()
    print("   Patched record action:", patched_rec["action_taken"])
    assert patched_rec["action_taken"] == "Provided 30 iron tablets & scheduled checkup"

    print("\n>> Testing 7: Govt Excel (.xlsx) Stream Export (/api/register/ASHA-1042/export-xlsx)...")
    resp = client.get("/api/register/ASHA-1042/export-xlsx")
    assert resp.status_code == 200, f"Excel export failed: {resp.text}"
    assert "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" in resp.headers["content-type"]
    assert len(resp.content) > 1000, "Excel file is empty"
    print(f"   Excel export generated successfully! Size: {len(resp.content)} bytes.")

    print("\n==========================================")
    print(" ALL 7 BACKEND TESTS PASSED FLAWLESSLY! ")
    print("==========================================")

if __name__ == "__main__":
    test_backend_end_to_end()
