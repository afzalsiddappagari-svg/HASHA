from datetime import date
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import HealthVisitRecord, AshaWorker
from app.schemas import HealthRecordResponse, HealthRecordUpdate
from app.services.excel_service import generate_govt_health_register_xlsx

router = APIRouter(prefix="/api/register", tags=["Field Register & Excel Export"])


@router.get("/{asha_id}", response_model=List[HealthRecordResponse])
def get_worker_register(asha_id: str, db: Session = Depends(get_db)):
    """Retrieves all community health visit records for the specified ASHA worker."""
    records = db.query(HealthVisitRecord).filter(
        HealthVisitRecord.asha_id == asha_id
    ).order_by(HealthVisitRecord.id.desc()).all()

    return records


@router.patch("/row/{row_id}", response_model=HealthRecordResponse)
def update_register_cell(
    row_id: int,
    payload: HealthRecordUpdate,
    db: Session = Depends(get_db)
):
    """
    Persists manual tap-to-edit cell modifications made by the ASHA worker
    in the interactive clinical spreadsheet grid.
    """
    record = db.query(HealthVisitRecord).filter(HealthVisitRecord.id == row_id).first()
    if not record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Health record with ID {row_id} not found."
        )

    # Apply only provided fields
    update_data = payload.dict(exclude_unset=True)
    for field, value in update_data.items():
        if value is not None:
            setattr(record, field, value)

    db.commit()
    db.refresh(record)

    return record


@router.delete("/row/{row_id}", status_code=status.HTTP_200_OK)
def delete_register_row(row_id: int, db: Session = Depends(get_db)):
    """Deletes an obsolete or erroneous visit row from the register."""
    record = db.query(HealthVisitRecord).filter(HealthVisitRecord.id == row_id).first()
    if not record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Health record with ID {row_id} not found."
        )

    db.delete(record)
    db.commit()

    return {"status": "success", "message": f"Record {row_id} deleted successfully."}


@router.get("/{asha_id}/export-xlsx")
def export_govt_excel_register(asha_id: str, db: Session = Depends(get_db)):
    """
    Dynamically generates and streams a styled Government of India National Health Mission (NHM)
    standardized Excel (.xlsx) register ready for official portal upload or sharing with PHC Medical Officer.
    """
    worker = db.query(AshaWorker).filter(AshaWorker.asha_id == asha_id).first()
    records = db.query(HealthVisitRecord).filter(
        HealthVisitRecord.asha_id == asha_id
    ).order_by(HealthVisitRecord.id.asc()).all()

    excel_stream = generate_govt_health_register_xlsx(worker, records)
    today_str = date.today().isoformat()
    filename = f"HASHA_Register_{today_str}.xlsx"

    headers = {
        "Content-Disposition": f'attachment; filename="{filename}"'
    }

    return StreamingResponse(
        excel_stream,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers=headers
    )
