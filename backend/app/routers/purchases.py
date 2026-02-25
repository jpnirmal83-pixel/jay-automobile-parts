"""Purchase entry routes."""
from typing import List
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Purchase, PurchaseItem, Product, Supplier
from app.schemas import PurchaseCreate, PurchaseItemCreate
from app.auth import get_current_user

router = APIRouter()


@router.post("/")
def create_purchase(
    data: PurchaseCreate,
    db: Session = Depends(get_db),
    _=Depends(get_current_user),
):
    """Create purchase entry and add stock."""
    supplier = db.query(Supplier).filter(Supplier.id == data.supplier_id).first()
    if not supplier:
        raise HTTPException(status_code=404, detail="Supplier not found")

    total_amount = 0.0
    for item_data in data.items:
        product = db.query(Product).filter(Product.id == item_data.product_id).first()
        if not product:
            raise HTTPException(status_code=404, detail=f"Product {item_data.product_id} not found")
        total_amount += item_data.quantity * item_data.price

    purchase = Purchase(
        supplier_id=data.supplier_id,
        total_amount=total_amount,
        notes=data.notes,
    )
    db.add(purchase)
    db.flush()

    for item_data in data.items:
        db.add(PurchaseItem(
            purchase_id=purchase.id,
            product_id=item_data.product_id,
            quantity=item_data.quantity,
            price=item_data.price,
        ))
        product = db.query(Product).filter(Product.id == item_data.product_id).first()
        product.stock_quantity += item_data.quantity

    db.commit()
    db.refresh(purchase)
    return purchase


@router.get("/")
def list_purchases(
    limit: int = 50,
    db: Session = Depends(get_db),
    _=Depends(get_current_user),
):
    """List recent purchases."""
    purchases = db.query(Purchase).order_by(Purchase.created_at.desc()).limit(limit).all()
    return [
        {
            "id": p.id,
            "supplier_name": p.supplier.supplier_name if p.supplier else "-",
            "total_amount": p.total_amount,
            "created_at": p.created_at.isoformat() if p.created_at else None,
        }
        for p in purchases
    ]
