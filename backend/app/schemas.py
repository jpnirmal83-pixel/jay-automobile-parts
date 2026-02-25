"""Pydantic schemas for API validation."""
from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, EmailStr


# User Schemas
class UserBase(BaseModel):
    name: str
    email: EmailStr
    role: str = "staff"


class UserCreate(UserBase):
    password: str


class UserUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[EmailStr] = None
    role: Optional[str] = None
    password: Optional[str] = None


class UserResponse(UserBase):
    id: int
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True


# Auth Schemas
class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


# Customer Schemas
class CustomerBase(BaseModel):
    customer_name: str
    phone: Optional[str] = None
    address: Optional[str] = None
    gst_number: Optional[str] = None


class CustomerCreate(CustomerBase):
    pass


class CustomerUpdate(BaseModel):
    customer_name: Optional[str] = None
    phone: Optional[str] = None
    address: Optional[str] = None
    gst_number: Optional[str] = None


class CustomerResponse(CustomerBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True


# Supplier Schemas
class SupplierBase(BaseModel):
    supplier_name: str
    phone: Optional[str] = None
    address: Optional[str] = None


class SupplierCreate(SupplierBase):
    pass


class SupplierResponse(SupplierBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True


# Category Schemas
class CategoryBase(BaseModel):
    category_name: str


class CategoryCreate(CategoryBase):
    pass


class CategoryResponse(CategoryBase):
    id: int

    class Config:
        from_attributes = True


# Product Schemas
class ProductBase(BaseModel):
    product_name: str
    part_number: Optional[str] = None
    category_id: Optional[int] = None
    supplier_id: Optional[int] = None
    purchase_price: float = 0
    selling_price: float
    gst_percentage: float = 18
    hsn_code: str = "8708"
    stock_quantity: int = 0
    min_stock_alert: int = 5
    barcode: Optional[str] = None


class ProductCreate(ProductBase):
    pass


class ProductUpdate(BaseModel):
    product_name: Optional[str] = None
    part_number: Optional[str] = None
    category_id: Optional[int] = None
    supplier_id: Optional[int] = None
    purchase_price: Optional[float] = None
    selling_price: Optional[float] = None
    gst_percentage: Optional[float] = None
    hsn_code: Optional[str] = None
    stock_quantity: Optional[int] = None
    min_stock_alert: Optional[int] = None
    barcode: Optional[str] = None


class ProductResponse(ProductBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True


# Invoice Schemas
class InvoiceItemBase(BaseModel):
    product_id: int
    quantity: int
    price: float
    gst_amount: float = 0
    subtotal: float


class InvoiceItemCreate(BaseModel):
    product_id: int
    quantity: int
    price: float


class InvoiceItemResponse(InvoiceItemBase):
    id: int
    invoice_id: int

    class Config:
        from_attributes = True


class InvoiceBase(BaseModel):
    customer_id: int
    discount: float = 0
    payment_mode: str = "cash"


class InvoiceCreate(InvoiceBase):
    items: List[InvoiceItemCreate]


class InvoiceResponse(InvoiceBase):
    id: int
    invoice_number: str
    total_amount: float
    gst_amount: float
    created_at: datetime
    items: List[InvoiceItemResponse] = []

    class Config:
        from_attributes = True


class InvoiceWithCustomer(InvoiceResponse):
    customer: CustomerResponse


# Purchase Schemas
class PurchaseItemCreate(BaseModel):
    product_id: int
    quantity: int
    price: float


class PurchaseCreate(BaseModel):
    supplier_id: int
    items: List[PurchaseItemCreate]
    notes: Optional[str] = None


# Return Schemas
class ReturnItemCreate(BaseModel):
    product_id: int
    quantity: int
    price: float


class SaleReturnCreate(BaseModel):
    invoice_id: int
    items: List[ReturnItemCreate]
    reason: Optional[str] = None


# Dashboard Schemas
class DashboardStats(BaseModel):
    total_sales_today: float
    total_revenue: float
    low_stock_count: int
    recent_invoices: List[InvoiceResponse]
    monthly_sales: List[dict]


# Report Schemas
class SalesReport(BaseModel):
    date: str
    total_sales: float
    invoice_count: int
