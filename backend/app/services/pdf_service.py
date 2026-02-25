"""PDF Invoice generation using ReportLab."""
import io
from datetime import datetime
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
from reportlab.lib.enums import TA_CENTER, TA_RIGHT, TA_LEFT

from app.config import get_settings

settings = get_settings()


def generate_invoice_pdf(invoice_data: dict) -> bytes:
    """Generate PDF invoice and return as bytes."""
    buffer = io.BytesIO()

    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        rightMargin=15*mm,
        leftMargin=15*mm,
        topMargin=15*mm,
        bottomMargin=15*mm,
    )

    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        name='Title',
        parent=styles['Heading1'],
        fontSize=18,
        textColor=colors.HexColor('#DC2626'),
        alignment=TA_CENTER,
    )
    normal_style = styles['Normal']
    small_style = ParagraphStyle(
        name='Small',
        parent=normal_style,
        fontSize=9,
    )

    # Header
    elements = []
    elements.append(Paragraph(settings.SHOP_NAME, title_style))
    elements.append(Spacer(1, 5*mm))
    elements.append(Paragraph(
        f"GST No: {settings.SHOP_GST_NUMBER} | {settings.SHOP_ADDRESS} | {settings.SHOP_PHONE}",
        small_style
    ))
    elements.append(Spacer(1, 8*mm))

    # Invoice title
    elements.append(Paragraph("TAX INVOICE", styles['Heading2']))
    elements.append(Spacer(1, 5*mm))

    # Invoice details
    inv = invoice_data
    inv_date = inv.get('created_at', datetime.utcnow())
    if isinstance(inv_date, str):
        inv_date = datetime.fromisoformat(inv_date.replace('Z', '+00:00'))
    inv_date_str = inv_date.strftime('%d/%m/%Y %H:%M') if hasattr(inv_date, 'strftime') else str(inv_date)

    details_data = [
        ['Invoice No:', inv.get('invoice_number', ''), 'Date:', inv_date_str],
        ['Payment Mode:', inv.get('payment_mode', 'Cash').upper(), 'Discount:', f"₹{inv.get('discount', 0):.2f}"],
    ]
    details_table = Table(details_data, colWidths=[80, 120, 80, 120])
    details_table.setStyle(TableStyle([
        ('FONTNAME', (0, 0), (0, -1), 'Helvetica-Bold'),
        ('FONTNAME', (2, 0), (2, -1), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, -1), 10),
    ]))
    elements.append(details_table)
    elements.append(Spacer(1, 8*mm))

    # Customer details
    customer = inv.get('customer', {}) or {}
    cust_data = [
        ['Bill To:'],
        ['Name:', customer.get('customer_name', 'Walk-in Customer')],
        ['Phone:', customer.get('phone', '-')],
        ['Address:', customer.get('address', '-')],
        ['GST No:', customer.get('gst_number', '-')],
    ]
    cust_table = Table(cust_data, colWidths=[80, 300])
    cust_table.setStyle(TableStyle([
        ('FONTNAME', (0, 0), (0, 0), 'Helvetica-Bold'),
        ('FONTNAME', (0, 1), (0, -1), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, -1), 10),
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#F3F4F6')),
    ]))
    elements.append(cust_table)
    elements.append(Spacer(1, 10*mm))

    # Items table
    items = inv.get('items', [])
    items_header = ['#', 'Product', 'HSN', 'Qty', 'Rate (₹)', 'GST %', 'GST Amt (₹)', 'Total (₹)']
    items_data = [items_header]

    for idx, item in enumerate(items, 1):
        product = item.get('product', {}) or {}
        items_data.append([
            str(idx),
            product.get('product_name', item.get('product_name', '-')),
            product.get('hsn_code', '8708'),
            str(item.get('quantity', 0)),
            f"{item.get('price', 0):.2f}",
            f"{product.get('gst_percentage', 18)}%",
            f"{item.get('gst_amount', 0):.2f}",
            f"{item.get('subtotal', 0):.2f}",
        ])

    items_table = Table(items_data, colWidths=[20, 120, 40, 35, 60, 45, 55, 60])
    items_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#DC2626')),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, -1), 9),
        ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
        ('ALIGN', (1, 0), (1, -1), 'LEFT'),
        ('ALIGN', (4, 0), (-1, -1), 'RIGHT'),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.grey),
        ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.HexColor('#F9FAFB')]),
    ]))
    elements.append(items_table)
    elements.append(Spacer(1, 8*mm))

    # Totals
    total_amount = inv.get('total_amount', 0)
    gst_amount = inv.get('gst_amount', 0)
    discount = inv.get('discount', 0)
    grand_total = total_amount

    totals_data = [
        ['Subtotal:', f"₹{total_amount - gst_amount:.2f}"],
        ['GST Amount:', f"₹{gst_amount:.2f}"],
        ['Discount:', f"₹{discount:.2f}"],
        ['Grand Total:', f"₹{grand_total:.2f}"],
    ]
    totals_table = Table(totals_data, colWidths=[400, 100])
    totals_table.setStyle(TableStyle([
        ('ALIGN', (0, 0), (0, -1), 'RIGHT'),
        ('ALIGN', (1, 0), (1, -1), 'RIGHT'),
        ('FONTNAME', (0, -1), (-1, -1), 'Helvetica-Bold'),
        ('FONTSIZE', (0, -1), (-1, -1), 12),
        ('BACKGROUND', (0, -1), (-1, -1), colors.HexColor('#F3F4F6')),
    ]))
    elements.append(totals_table)
    elements.append(Spacer(1, 15*mm))

    # Footer
    footer_data = [
        ['Authorized Signature', ''],
        ['', ''],
    ]
    footer_table = Table(footer_data, colWidths=[200, 300])
    footer_table.setStyle(TableStyle([
        ('ALIGN', (0, 0), (0, 0), 'CENTER'),
        ('LINEABOVE', (0, 1), (0, 1), 1, colors.black),
        ('FONTSIZE', (0, 0), (-1, -1), 9),
    ]))
    elements.append(footer_table)

    doc.build(elements)
    buffer.seek(0)
    return buffer.getvalue()
