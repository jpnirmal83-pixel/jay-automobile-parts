"""JPND Auto Parts - Main FastAPI Application."""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import os

from app.config import get_settings
from app.database import engine, Base
from app.models import User, Supplier  # Import models to register
from app.auth import get_password_hash
from app.routers import auth, users, customers, suppliers, categories, products, invoices, reports, purchases, returns

settings = get_settings()

app = FastAPI(
    title=settings.APP_NAME,
    description="Automobile Spare Parts Billing & Inventory Management API",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
async def startup():
    """Create tables and seed default admin and base data."""
    Base.metadata.create_all(bind=engine)
    from app.database import SessionLocal
    from sqlalchemy import exists
    db = SessionLocal()
    try:
        admin_exists = db.query(exists().where(User.email == "admin@jpndautoparts.com")).scalar()
        if not admin_exists:
            admin = User(
                name="Admin",
                email="admin@jpndautoparts.com",
                password=get_password_hash("admin123"),
                role="admin",
            )
            db.add(admin)
            db.commit()

        # Seed a few default suppliers if none exist (for dropdowns like Purchases)
        supplier_count = db.query(Supplier).count()
        if supplier_count == 0:
            default_suppliers = [
                Supplier(supplier_name="Bosch", phone="080-00000000", address="Bosch Auto Parts Dealer"),
                Supplier(supplier_name="TVS", phone="080-00000001", address="TVS Genuine Parts"),
                Supplier(supplier_name="Honda", phone="080-00000002", address="Honda Genuine Parts"),
            ]
            db.add_all(default_suppliers)
            db.commit()
    finally:
        db.close()


# Include routers
app.include_router(auth.router, prefix="/api/auth", tags=["Authentication"])
app.include_router(users.router, prefix="/api/users", tags=["Users"])
app.include_router(customers.router, prefix="/api/customers", tags=["Customers"])
app.include_router(suppliers.router, prefix="/api/suppliers", tags=["Suppliers"])
app.include_router(categories.router, prefix="/api/categories", tags=["Categories"])
app.include_router(products.router, prefix="/api/products", tags=["Products"])
app.include_router(invoices.router, prefix="/api/invoices", tags=["Invoices"])
app.include_router(reports.router, prefix="/api/reports", tags=["Reports"])
app.include_router(purchases.router, prefix="/api/purchases", tags=["Purchases"])
app.include_router(returns.router, prefix="/api/returns", tags=["Returns"])


@app.get("/")
def root():
    """API root."""
    return {"message": f"Welcome to {settings.APP_NAME} API", "docs": "/docs"}


@app.get("/api/health")
def health():
    """Health check."""
    return {"status": "ok"}
