# JPND Auto Parts - Billing & Inventory Management

Production-ready Automobile Spare Parts Billing & Inventory Management Web Application for retail/wholesale spare parts shops.

## Features

- **Product Management** - Add, edit, delete products, stock updates, barcode support
- **Customer Management** - Add customers, view purchase history
- **GST Billing (India)** - CGST/SGST calculation, HSN code support
- **Invoice Generation** - PDF invoices with shop details, tax breakdown
- **Stock Tracking** - Auto deduction on billing, low stock alerts
- **Sales Reports** - Daily/monthly reports, export to Excel/CSV
- **Admin Dashboard** - Analytics, charts, recent invoices
- **Authentication & Roles** - Admin and Staff roles
- **Purchase Entry** - Stock replenishment module
- **Return Management** - Sale return handling
- **Dark Mode** - Professional UI with dark grey + red accent

## Tech Stack

**Frontend:** React.js (Vite), Tailwind CSS, ShadCN UI, Axios, React Router, Recharts  
**Backend:** Python (FastAPI)  
**Database:** MySQL  
**Other:** ReportLab (PDF), OpenPyXL (Excel export)

## Prerequisites

- Node.js 18+
- Python 3.10+
- MySQL 8+

## Quick Start

### 1. Database Setup

```bash
# Create MySQL database and run init script
mysql -u root -p < database/init.sql
```

Or manually create database `jpnd_auto_parts` and run the SQL in `database/init.sql`.

### 2. Backend Setup

```bash
cd backend
python -m venv venv

# Windows
venv\Scripts\activate

# Linux/Mac
source venv/bin/activate

pip install -r requirements.txt
cp .env.example .env
# Edit .env with your MySQL credentials and SECRET_KEY

uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### 3. Frontend Setup

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

### 4. Default Login

- **Email:** admin@jpndautoparts.com  
- **Password:** admin123

## Project Structure

```
JPND_Auto_Parts/
├── backend/
│   ├── app/
│   │   ├── routers/      # API routes
│   │   ├── services/     # PDF, Excel export
│   │   ├── auth.py
│   │   ├── config.py
│   │   ├── database.py
│   │   ├── main.py
│   │   ├── models.py
│   │   └── schemas.py
│   └── requirements.txt
├── database/
│   └── init.sql          # MySQL schema
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── lib/
│   │   └── pages/
│   └── package.json
└── README.md
```

## Environment Variables

### Backend (.env)

| Variable | Description |
|----------|-------------|
| DATABASE_URL | MySQL connection string |
| SECRET_KEY | JWT secret key |
| SHOP_NAME | Shop name for invoices |
| SHOP_GST_NUMBER | GST number |
| SHOP_ADDRESS | Shop address |
| SHOP_PHONE | Contact number |

### Frontend (.env)

| Variable | Description |
|----------|-------------|
| VITE_API_URL | Backend API URL (default: http://localhost:8000) |

## API Documentation

When the backend is running, visit:
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## License

MIT
