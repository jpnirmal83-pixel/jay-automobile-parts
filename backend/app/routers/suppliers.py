"""Supplier management routes."""
from typing import List
from fastapi import APIRouter, Depends, Query, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import or_

from app.database import get_db
from app.models import Supplier
from app.schemas import SupplierCreate, SupplierResponse
from app.auth import get_current_user

router = APIRouter()


@router.get("/", response_model=List[SupplierResponse])
def list_suppliers(
    search: str = Query(None),
    db: Session = Depends(get_db),
    _=Depends(get_current_user),
):
    """List all suppliers."""
    q = db.query(Supplier)
    if search:
        t = f"%{search}%"
        q = q.filter(or_(Supplier.supplier_name.ilike(t), Supplier.phone.ilike(t)))
    return q.order_by(Supplier.supplier_name).all()


@router.post("/", response_model=SupplierResponse)
def create_supplier(
    data: SupplierCreate,
    db: Session = Depends(get_db),
    _=Depends(get_current_user),
):
    """Create new supplier."""
    supplier = Supplier(**data.model_dump())
    db.add(supplier)
    db.commit()
    db.refresh(supplier)
    return supplier


@router.get("/{supplier_id}", response_model=SupplierResponse)
def get_supplier(
    supplier_id: int,
    db: Session = Depends(get_db),
    _=Depends(get_current_user),
):
    """Get supplier by ID."""
    supplier = db.query(Supplier).filter(Supplier.id == supplier_id).first()
    if not supplier:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Supplier not found")
    return supplier


@router.put("/{supplier_id}", response_model=SupplierResponse)
def update_supplier(
    supplier_id: int,
    data: SupplierCreate,
    db: Session = Depends(get_db),
    _=Depends(get_current_user),
):
    """Update supplier."""
    from fastapi import HTTPException
    supplier = db.query(Supplier).filter(Supplier.id == supplier_id).first()
    if not supplier:
        raise HTTPException(status_code=404, detail="Supplier not found")
    for k, v in data.model_dump().items():
        setattr(supplier, k, v)
    db.commit()
    db.refresh(supplier)
    return supplier


@router.delete("/{supplier_id}")
def delete_supplier(
    supplier_id: int,
    db: Session = Depends(get_db),
    _=Depends(get_current_user),
):
    """Delete supplier."""
    from fastapi import HTTPException
    supplier = db.query(Supplier).filter(Supplier.id == supplier_id).first()
    if not supplier:
        raise HTTPException(status_code=404, detail="Supplier not found")
    db.delete(supplier)
    db.commit()
    return {"message": "Supplier deleted"}
