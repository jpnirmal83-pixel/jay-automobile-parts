"""Reports and analytics routes."""
from typing import List, Optional
from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, Query
from fastapi.responses import Response
from sqlalchemy.orm import Session
from sqlalchemy import func, and_

from app.database import get_db
from app.models import Invoice, Product
from app.auth import get_current_user
from app.services.export_service import export_sales_to_excel, export_sales_to_csv

router = APIRouter()


@router.get("/dashboard")
def get_dashboard_stats(
    db: Session = Depends(get_db),
    _=Depends(get_current_user),
):
    """Get dashboard statistics."""
    today = datetime.utcnow().date()
    today_start = datetime.combine(today, datetime.min.time())

    # Total sales today
    sales_today = db.query(func.coalesce(func.sum(Invoice.total_amount), 0)).filter(
        func.date(Invoice.created_at) == today
    ).scalar() or 0

    # Total revenue (all time)
    total_revenue = db.query(func.coalesce(func.sum(Invoice.total_amount), 0)).scalar() or 0

    # Low stock count
    low_stock = db.query(func.count(Product.id)).filter(
        Product.stock_quantity <= Product.min_stock_alert
    ).scalar() or 0

    # Recent invoices
    recent = db.query(Invoice).order_by(Invoice.created_at.desc()).limit(10).all()

    # Monthly sales for chart (last 6 months)
    six_months_ago = today - timedelta(days=180)
    monthly = db.query(
        func.date_format(Invoice.created_at, "%Y-%m").label("month"),
        func.sum(Invoice.total_amount).label("total"),
    ).filter(Invoice.created_at >= six_months_ago).group_by("month").order_by("month").all()

    monthly_sales = [{"month": m[0], "total": float(m[1] or 0)} for m in monthly]

    return {
        "total_sales_today": float(sales_today),
        "total_revenue": float(total_revenue),
        "low_stock_count": low_stock,
        "recent_invoices": [
            {
                "id": inv.id,
                "invoice_number": inv.invoice_number,
                "total_amount": inv.total_amount,
                "created_at": inv.created_at.isoformat() if inv.created_at else None,
                "customer_name": inv.customer.customer_name if inv.customer else "Walk-in",
            }
            for inv in recent
        ],
        "monthly_sales": monthly_sales,
    }


@router.get("/sales")
def get_sales_report(
    start_date: Optional[str] = Query(None),
    end_date: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    _=Depends(get_current_user),
):
    """Get sales report with date range filter."""
    q = db.query(Invoice)
    if start_date:
        try:
            sd = datetime.fromisoformat(start_date.replace("Z", "+00:00")).date()
            q = q.filter(func.date(Invoice.created_at) >= sd)
        except ValueError:
            pass
    if end_date:
        try:
            ed = datetime.fromisoformat(end_date.replace("Z", "+00:00")).date()
            q = q.filter(func.date(Invoice.created_at) <= ed)
        except ValueError:
            pass

    invoices = q.order_by(Invoice.created_at.desc()).all()
    reports = []
    for inv in invoices:
        reports.append({
            "id": inv.id,
            "date": inv.created_at.strftime("%Y-%m-%d") if inv.created_at else "",
            "invoice_number": inv.invoice_number,
            "customer_name": inv.customer.customer_name if inv.customer else "Walk-in",
            "total_amount": inv.total_amount,
            "gst_amount": inv.gst_amount,
            "payment_mode": inv.payment_mode,
        })
    return reports


@router.get("/sales/export/excel")
def export_sales_excel(
    start_date: Optional[str] = Query(None),
    end_date: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    _=Depends(get_current_user),
):
    """Export sales report to Excel."""
    q = db.query(Invoice)
    if start_date:
        try:
            sd = datetime.fromisoformat(start_date.replace("Z", "+00:00")).date()
            q = q.filter(func.date(Invoice.created_at) >= sd)
        except ValueError:
            pass
    if end_date:
        try:
            ed = datetime.fromisoformat(end_date.replace("Z", "+00:00")).date()
            q = q.filter(func.date(Invoice.created_at) <= ed)
        except ValueError:
            pass
    invoices = q.order_by(Invoice.created_at.desc()).all()
    reports = [
        {
            "date": inv.created_at.strftime("%Y-%m-%d") if inv.created_at else "",
            "invoice_number": inv.invoice_number,
            "customer_name": inv.customer.customer_name if inv.customer else "Walk-in",
            "total_amount": inv.total_amount,
            "gst_amount": inv.gst_amount,
            "payment_mode": inv.payment_mode,
        }
        for inv in invoices
    ]
    excel_bytes = export_sales_to_excel(reports)
    return Response(
        content=excel_bytes,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": 'attachment; filename="sales_report.xlsx"'},
    )


@router.get("/sales/export/csv")
def export_sales_csv(
    start_date: Optional[str] = Query(None),
    end_date: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    _=Depends(get_current_user),
):
    """Export sales report to CSV."""
    q = db.query(Invoice)
    if start_date:
        try:
            sd = datetime.fromisoformat(start_date.replace("Z", "+00:00")).date()
            q = q.filter(func.date(Invoice.created_at) >= sd)
        except ValueError:
            pass
    if end_date:
        try:
            ed = datetime.fromisoformat(end_date.replace("Z", "+00:00")).date()
            q = q.filter(func.date(Invoice.created_at) <= ed)
        except ValueError:
            pass
    invoices = q.order_by(Invoice.created_at.desc()).all()
    reports = [
        {
            "date": inv.created_at.strftime("%Y-%m-%d") if inv.created_at else "",
            "invoice_number": inv.invoice_number,
            "customer_name": inv.customer.customer_name if inv.customer else "Walk-in",
            "total_amount": inv.total_amount,
            "gst_amount": inv.gst_amount,
            "payment_mode": inv.payment_mode,
        }
        for inv in invoices
    ]
    csv_content = export_sales_to_csv(reports)
    return Response(
        content=csv_content,
        media_type="text/csv",
        headers={"Content-Disposition": 'attachment; filename="sales_report.csv"'},
    )
