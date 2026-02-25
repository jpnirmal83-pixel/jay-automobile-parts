"""Sale return management routes."""
from typing import List
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import SaleReturn, ReturnItem, Invoice, Product
from app.schemas import SaleReturnCreate
from app.auth import get_current_user

router = APIRouter()


def _generate_return_number(db: Session) -> str:
    """Generate unique return number."""
    today = datetime.utcnow().strftime("%Y%m%d")
    prefix = f"RET-{today}-"
    last = db.query(SaleReturn).filter(SaleReturn.return_number.like(f"{prefix}%")).order_by(SaleReturn.id.desc()).first()
    num = 1 if not last else int(last.return_number.split("-")[-1]) + 1
    return f"{prefix}{num:04d}"


@router.post("/")
def create_return(
    data: SaleReturnCreate,
    db: Session = Depends(get_db),
    _=Depends(get_current_user),
):
    """Create sale return - add stock back and record return."""
    invoice = db.query(Invoice).filter(Invoice.id == data.invoice_id).first()
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")

    total_amount = 0.0
    return_items = []
    for rid in data.items:
        product = db.query(Product).filter(Product.id == rid.product_id).first()
        if not product:
            raise HTTPException(status_code=404, detail=f"Product {rid.product_id} not found")
        amt = rid.quantity * rid.price
        total_amount += amt
        return_items.append({"product_id": rid.product_id, "quantity": rid.quantity, "price": rid.price})

    return_number = _generate_return_number(db)
    sale_return = SaleReturn(
        invoice_id=data.invoice_id,
        return_number=return_number,
        total_amount=total_amount,
        reason=data.reason,
    )
    db.add(sale_return)
    db.flush()

    for ri in return_items:
        db.add(ReturnItem(
            return_id=sale_return.id,
            product_id=ri["product_id"],
            quantity=ri["quantity"],
            price=ri["price"],
        ))
        product = db.query(Product).filter(Product.id == ri["product_id"]).first()
        product.stock_quantity += ri["quantity"]

    db.commit()
    db.refresh(sale_return)
    return sale_return


@router.get("/")
def list_returns(
    limit: int = 50,
    db: Session = Depends(get_db),
    _=Depends(get_current_user),
):
    """List recent returns."""
    returns = db.query(SaleReturn).order_by(SaleReturn.created_at.desc()).limit(limit).all()
    return [
        {
            "id": r.id,
            "return_number": r.return_number,
            "invoice_id": r.invoice_id,
            "total_amount": r.total_amount,
            "reason": r.reason,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in returns
    ]
