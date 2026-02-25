"""Invoice and billing routes."""
from typing import List
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import Response
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Invoice, InvoiceItem, Product, Customer
from app.schemas import InvoiceCreate, InvoiceResponse, InvoiceItemCreate
from app.auth import get_current_user
from app.services.pdf_service import generate_invoice_pdf

router = APIRouter()


def _generate_invoice_number(db: Session) -> str:
    """Generate unique invoice number (INV-YYYYMMDD-XXXX)."""
    today = datetime.utcnow().strftime("%Y%m%d")
    prefix = f"INV-{today}-"
    last = db.query(Invoice).filter(Invoice.invoice_number.like(f"{prefix}%")).order_by(Invoice.id.desc()).first()
    num = 1 if not last else int(last.invoice_number.split("-")[-1]) + 1
    return f"{prefix}{num:04d}"


def _calc_gst(amount: float, gst_pct: float) -> tuple:
    """Calculate CGST and SGST (India - split 50/50). Returns (cgst, sgst, total_with_gst)."""
    tax = amount * (gst_pct / 100)
    cgst = sgst = tax / 2
    return cgst, sgst, amount + tax


@router.get("/", response_model=List[InvoiceResponse])
def list_invoices(
    limit: int = 50,
    db: Session = Depends(get_db),
    _=Depends(get_current_user),
):
    """List recent invoices."""
    return db.query(Invoice).order_by(Invoice.created_at.desc()).limit(limit).all()


@router.post("/", response_model=InvoiceResponse)
def create_invoice(
    data: InvoiceCreate,
    db: Session = Depends(get_db),
    _=Depends(get_current_user),
):
    """Create invoice, deduct stock, and generate invoice number."""
    customer = db.query(Customer).filter(Customer.id == data.customer_id).first()
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")

    invoice_number = _generate_invoice_number(db)
    total_amount = 0.0
    gst_amount = 0.0
    items_to_add = []

    for item_data in data.items:
        product = db.query(Product).filter(Product.id == item_data.product_id).first()
        if not product:
            raise HTTPException(status_code=404, detail=f"Product {item_data.product_id} not found")
        if product.stock_quantity < item_data.quantity:
            raise HTTPException(
                status_code=400,
                detail=f"Insufficient stock for {product.product_name}. Available: {product.stock_quantity}",
            )
        price = item_data.price
        qty = item_data.quantity
        subtotal_before_gst = price * qty
        cgst, sgst, subtotal = _calc_gst(subtotal_before_gst, product.gst_percentage)
        item_gst = cgst + sgst
        total_amount += subtotal
        gst_amount += item_gst

        items_to_add.append({
            "product": product,
            "product_id": product.id,
            "quantity": qty,
            "price": price,
            "gst_amount": item_gst,
            "subtotal": subtotal,
        })

    total_amount -= data.discount
    invoice = Invoice(
        invoice_number=invoice_number,
        customer_id=data.customer_id,
        total_amount=total_amount,
        gst_amount=gst_amount,
        discount=data.discount,
        payment_mode=data.payment_mode,
    )
    db.add(invoice)
    db.flush()

    for it in items_to_add:
        db.add(InvoiceItem(
            invoice_id=invoice.id,
            product_id=it["product_id"],
            quantity=it["quantity"],
            price=it["price"],
            gst_amount=it["gst_amount"],
            subtotal=it["subtotal"],
        ))
        # Deduct stock
        it["product"].stock_quantity -= it["quantity"]

    db.commit()
    db.refresh(invoice)
    return invoice


@router.get("/{invoice_id}", response_model=InvoiceResponse)
def get_invoice(
    invoice_id: int,
    db: Session = Depends(get_db),
    _=Depends(get_current_user),
):
    """Get invoice by ID."""
    invoice = db.query(Invoice).filter(Invoice.id == invoice_id).first()
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")
    return invoice


@router.get("/{invoice_id}/pdf")
def download_invoice_pdf(
    invoice_id: int,
    db: Session = Depends(get_db),
    _=Depends(get_current_user),
):
    """Download invoice as PDF."""
    invoice = db.query(Invoice).filter(Invoice.id == invoice_id).first()
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")

    items_data = []
    for ii in invoice.items:
        p = ii.product
        items_data.append({
            "product_id": ii.product_id,
            "product": {"product_name": p.product_name, "hsn_code": getattr(p, "hsn_code", "8708"), "gst_percentage": getattr(p, "gst_percentage", 18)} if p else {},
            "product_name": p.product_name if p else "-",
            "quantity": ii.quantity,
            "price": ii.price,
            "gst_amount": ii.gst_amount,
            "subtotal": ii.subtotal,
        })

    inv_dict = {
        "invoice_number": invoice.invoice_number,
        "customer": {
            "customer_name": invoice.customer.customer_name if invoice.customer else "Walk-in",
            "phone": invoice.customer.phone if invoice.customer else "",
            "address": invoice.customer.address if invoice.customer else "",
            "gst_number": invoice.customer.gst_number if invoice.customer else "",
        },
        "total_amount": invoice.total_amount,
        "gst_amount": invoice.gst_amount,
        "discount": invoice.discount,
        "payment_mode": invoice.payment_mode,
        "created_at": invoice.created_at.isoformat() if invoice.created_at else None,
        "items": items_data,
    }

    pdf_bytes = generate_invoice_pdf(inv_dict)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="invoice_{invoice.invoice_number}.pdf"'},
    )
