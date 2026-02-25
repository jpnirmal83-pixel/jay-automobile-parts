"""Customer management routes."""
from typing import List
from fastapi import APIRouter, Depends, Query, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import or_

from app.database import get_db
from app.models import Customer, Invoice
from app.schemas import CustomerCreate, CustomerResponse, CustomerUpdate, InvoiceResponse
from app.auth import get_current_user

router = APIRouter()


@router.get("/", response_model=List[CustomerResponse])
def list_customers(
    search: str = Query(None),
    db: Session = Depends(get_db),
    _=Depends(get_current_user),
):
    """List all customers with optional search."""
    q = db.query(Customer)
    if search:
        search_term = f"%{search}%"
        q = q.filter(
            or_(
                Customer.customer_name.ilike(search_term),
                Customer.phone.ilike(search_term),
                Customer.gst_number.ilike(search_term),
            )
        )
    return q.order_by(Customer.customer_name).all()


@router.post("/", response_model=CustomerResponse)
def create_customer(
    data: CustomerCreate,
    db: Session = Depends(get_db),
    _=Depends(get_current_user),
):
    """Create new customer."""
    customer = Customer(**data.model_dump())
    db.add(customer)
    db.commit()
    db.refresh(customer)
    return customer


@router.get("/{customer_id}", response_model=CustomerResponse)
def get_customer(
    customer_id: int,
    db: Session = Depends(get_db),
    _=Depends(get_current_user),
):
    """Get customer by ID."""
    customer = db.query(Customer).filter(Customer.id == customer_id).first()
    if not customer:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Customer not found")
    return customer


@router.get("/{customer_id}/invoices", response_model=List[InvoiceResponse])
def get_customer_invoices(
    customer_id: int,
    db: Session = Depends(get_db),
    _=Depends(get_current_user),
):
    """Get customer purchase history."""
    invoices = db.query(Invoice).filter(Invoice.customer_id == customer_id).order_by(Invoice.created_at.desc()).all()
    return invoices


@router.put("/{customer_id}", response_model=CustomerResponse)
def update_customer(
    customer_id: int,
    data: CustomerUpdate,
    db: Session = Depends(get_db),
    _=Depends(get_current_user),
):
    """Update customer."""
    customer = db.query(Customer).filter(Customer.id == customer_id).first()
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    for k, v in data.model_dump(exclude_unset=True).items():
        setattr(customer, k, v)
    db.commit()
    db.refresh(customer)
    return customer


@router.delete("/{customer_id}")
def delete_customer(
    customer_id: int,
    db: Session = Depends(get_db),
    _=Depends(get_current_user),
):
    """Delete customer."""
    customer = db.query(Customer).filter(Customer.id == customer_id).first()
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    db.delete(customer)
    db.commit()
    return {"message": "Customer deleted"}
