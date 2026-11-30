import io
from datetime import date
from typing import List
import openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter

from app.models import HealthVisitRecord, AshaWorker

def generate_govt_health_register_xlsx(
    worker: AshaWorker,
    records: List[HealthVisitRecord]
) -> io.BytesIO:
    """
    Generates an official Government of India NHM standard .xlsx workbook
    with clinical styling, colored headers, high-risk alert highlighting,
    and auto-fitted column widths.
    """
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "ASHA_Register"

    today_str = date.today().isoformat()
    worker_name = worker.full_name if worker else "Padma Rani"
    asha_id = worker.asha_id if worker else "ASHA-1042"
    ward_phc = worker.ward_phc if worker else "Ward 4, Tirupati Rural PHC"
    state = worker.state if worker else "Andhra Pradesh"

    # Standard Black & White Excel Styling (Zero Color Fills)
    HEADER_FILL = PatternFill(start_color="F2F2F2", end_color="F2F2F2", fill_type="solid")

    TITLE_FONT = Font(name="Arial", size=12, bold=True, color="000000")
    SUB_TITLE_FONT = Font(name="Arial", size=10, bold=True, color="000000")
    META_FONT = Font(name="Arial", size=9, bold=False, color="000000")
    HEADER_FONT = Font(name="Arial", size=10, bold=True, color="000000")
    REGULAR_FONT = Font(name="Arial", size=10, color="000000")
    BOLD_FONT = Font(name="Arial", size=10, bold=True, color="000000")

    THIN_BORDER = Border(
        left=Side(style='thin', color='D1D5DB'),
        right=Side(style='thin', color='D1D5DB'),
        top=Side(style='thin', color='D1D5DB'),
        bottom=Side(style='thin', color='D1D5DB')
    )

    # 1. Main Title Block (Rows 1 & 2)
    ws.merge_cells("A1:I1")
    ws["A1"] = "GOVERNMENT OF INDIA • NATIONAL HEALTH MISSION (NHM)"
    ws["A1"].font = TITLE_FONT
    ws["A1"].alignment = Alignment(horizontal="center", vertical="center")
    ws.row_dimensions[1].height = 24

    ws.merge_cells("A2:I2")
    ws["A2"] = "ASHA COMMUNITY HEALTH REGISTER • DAILY FIELD ACTIVITY RECORD"
    ws["A2"].font = SUB_TITLE_FONT
    ws["A2"].alignment = Alignment(horizontal="center", vertical="center")
    ws.row_dimensions[2].height = 20

    # 2. Worker Metadata Strip (Row 3)
    ws.merge_cells("A3:I3")
    meta_text = f"ASHA Worker: {worker_name}  |  ASHA ID: {asha_id}  |  Ward/PHC: {ward_phc}  |  State: {state}  |  Exported: {today_str}"
    ws["A3"] = meta_text
    ws["A3"].font = META_FONT
    ws["A3"].alignment = Alignment(horizontal="center", vertical="center")
    ws.row_dimensions[3].height = 18

    # Row 4: Empty separator
    ws.row_dimensions[4].height = 8

    # 3. Column Headers (Row 5)
    headers = [
        "S.No",
        "Visit Date",
        "House No",
        "Patient Name",
        "Age",
        "Category",
        "Clinical Notes / Symptoms (Govt English)",
        "Action Taken / Clinical Referral",
        "Risk Priority"
    ]

    for col_num, header_title in enumerate(headers, 1):
        cell = ws.cell(row=5, column=col_num)
        cell.value = header_title
        cell.font = HEADER_FONT
        cell.fill = HEADER_FILL
        cell.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
        cell.border = THIN_BORDER
    ws.row_dimensions[5].height = 24

    # 4. Data Rows (Starting at Row 6)
    for idx, rec in enumerate(records, 1):
        row_idx = 5 + idx

        row_data = [
            idx,
            rec.visit_date or today_str,
            rec.house_no or "—",
            rec.patient_name or "Beneficiary",
            rec.age or "—",
            rec.category or "General Health",
            rec.symptoms_english or "Routine checkup",
            rec.action_taken or "Observation recorded",
            rec.priority or "ROUTINE"
        ]

        for col_idx, val in enumerate(row_data, 1):
            cell = ws.cell(row=row_idx, column=col_idx, value=val)
            cell.border = THIN_BORDER
            cell.font = BOLD_FONT if col_idx in [1, 3, 4] else REGULAR_FONT

            # Alignment
            if col_idx in [1, 2, 3, 5, 9]:
                cell.alignment = Alignment(horizontal="center", vertical="center")
            else:
                cell.alignment = Alignment(horizontal="left", vertical="center", wrap_text=True)

        ws.row_dimensions[row_idx].height = 20

    # 5. Set Optimal Column Widths
    col_widths = {
        1: 6,   # S.No
        2: 13,  # Visit Date
        3: 13,  # House No
        4: 22,  # Patient Name
        5: 8,   # Age
        6: 22,  # Category
        7: 48,  # Symptoms
        8: 42,  # Action Taken
        9: 15   # Priority
    }

    for col_idx, width in col_widths.items():
        col_letter = get_column_letter(col_idx)
        ws.column_dimensions[col_letter].width = width

    # Save to in-memory bytes buffer
    stream = io.BytesIO()
    wb.save(stream)
    stream.seek(0)
    return stream
