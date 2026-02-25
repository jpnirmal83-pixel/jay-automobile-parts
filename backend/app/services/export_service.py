"""Export reports to Excel/CSV."""
import io
from datetime import datetime
from typing import List, Dict
import openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side


def export_sales_to_excel(reports: List[Dict]) -> bytes:
    """Export sales report to Excel."""
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "Sales Report"

    # Header styles
    header_font = Font(bold=True, color="FFFFFF")
    header_fill = PatternFill(start_color="DC2626", end_color="DC2626", fill_type="solid")

    # Headers
    headers = ["Date", "Invoice Number", "Customer", "Total Amount", "GST Amount", "Payment Mode"]
    for col, header in enumerate(headers, 1):
        cell = ws.cell(row=1, column=col, value=header)
        cell.font = header_font
        cell.fill = header_fill
        cell.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)

    # Data
    for row_idx, report in enumerate(reports, 2):
        ws.cell(row=row_idx, column=1, value=report.get("date", ""))
        ws.cell(row=row_idx, column=2, value=report.get("invoice_number", ""))
        ws.cell(row=row_idx, column=3, value=report.get("customer_name", ""))
        ws.cell(row=row_idx, column=4, value=report.get("total_amount", 0))
        ws.cell(row=row_idx, column=5, value=report.get("gst_amount", 0))
        ws.cell(row=row_idx, column=6, value=report.get("payment_mode", ""))

    # Adjust column widths
    for col in range(1, len(headers) + 1):
        ws.column_dimensions[openpyxl.utils.get_column_letter(col)].width = 18

    buffer = io.BytesIO()
    wb.save(buffer)
    buffer.seek(0)
    return buffer.getvalue()


def export_sales_to_csv(reports: List[Dict]) -> str:
    """Export sales report to CSV string."""
    import csv
    buffer = io.StringIO()
    writer = csv.writer(buffer)
    writer.writerow(["Date", "Invoice Number", "Customer", "Total Amount", "GST Amount", "Payment Mode"])
    for report in reports:
        writer.writerow([
            report.get("date", ""),
            report.get("invoice_number", ""),
            report.get("customer_name", ""),
            report.get("total_amount", 0),
            report.get("gst_amount", 0),
            report.get("payment_mode", ""),
        ])
    return buffer.getvalue()
