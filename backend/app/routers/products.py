"""Product management routes."""
from typing import List
from fastapi import APIRouter, Depends, Query, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from sqlalchemy import or_

from app.database import get_db
from app.models import Product, Category, Supplier
from app.schemas import ProductCreate, ProductResponse, ProductUpdate
from app.auth import get_current_user

router = APIRouter()


@router.get("/", response_model=List[ProductResponse])
def list_products(
    search: str = Query(None),
    category_id: int = Query(None),
    low_stock_only: bool = Query(False),
    db: Session = Depends(get_db),
    _=Depends(get_current_user),
):
    """List all products with optional filters."""
    q = db.query(Product)
    if search:
        t = f"%{search}%"
        q = q.filter(
            or_(
                Product.product_name.ilike(t),
                Product.part_number.ilike(t),
                Product.barcode.ilike(t),
            )
        )
    if category_id:
        q = q.filter(Product.category_id == category_id)
    if low_stock_only:
        q = q.filter(Product.stock_quantity <= Product.min_stock_alert)
    return q.order_by(Product.product_name).all()


@router.get("/barcode/{barcode}", response_model=ProductResponse)
def get_product_by_barcode(
    barcode: str,
    db: Session = Depends(get_db),
    _=Depends(get_current_user),
):
    """Get product by barcode for billing."""
    product = db.query(Product).filter(Product.barcode == barcode).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return product


@router.post("/", response_model=ProductResponse)
def create_product(
    data: ProductCreate,
    db: Session = Depends(get_db),
    _=Depends(get_current_user),
):
    """Create new product."""
    product = Product(**data.model_dump())
    db.add(product)
    db.commit()
    db.refresh(product)
    return product


@router.get("/{product_id}", response_model=ProductResponse)
def get_product(
    product_id: int,
    db: Session = Depends(get_db),
    _=Depends(get_current_user),
):
    """Get product by ID."""
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return product


@router.put("/{product_id}", response_model=ProductResponse)
def update_product(
    product_id: int,
    data: ProductUpdate,
    db: Session = Depends(get_db),
    _=Depends(get_current_user),
):
    """Update product."""
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    for k, v in data.model_dump(exclude_unset=True).items():
        setattr(product, k, v)
    db.commit()
    db.refresh(product)
    return product


class StockUpdate(BaseModel):
    quantity: int


@router.patch("/{product_id}/stock")
def update_stock(
    product_id: int,
    data: StockUpdate,
    db: Session = Depends(get_db),
    _=Depends(get_current_user),
):
    """Update product stock quantity."""
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    product.stock_quantity = data.quantity
    db.commit()
    return {"message": "Stock updated", "stock_quantity": product.stock_quantity}


@router.delete("/{product_id}")
def delete_product(
    product_id: int,
    db: Session = Depends(get_db),
    _=Depends(get_current_user),
):
    """Delete product."""
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    db.delete(product)
    db.commit()
    return {"message": "Product deleted"}
