"""Run database init script using credentials from .env"""
import os
import sys

# Ensure we can import from app
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from sqlalchemy.engine.url import make_url
from app.config import get_settings

def main():
    settings = get_settings()
    url = make_url(settings.get_database_url())
    # Extract components (handle pymysql driver)
    host = url.host or "localhost"
    port = url.port or 3306
    user = url.username
    password = url.password or ""
    database = url.database or "jpnd_auto_parts"

    try:
        import pymysql
    except ImportError:
        print("pymysql not installed. Run: pip install pymysql")
        sys.exit(1)

    init_sql_path = os.path.join(os.path.dirname(__file__), "..", "database", "init.sql")
    with open(init_sql_path, "r", encoding="utf-8") as f:
        sql_content = f.read()

    # Split by semicolon, skip comments and empty
    statements = []
    for stmt in sql_content.split(";"):
        stmt = stmt.strip()
        if stmt and not stmt.startswith("--"):
            statements.append(stmt)

    conn = pymysql.connect(host=host, port=port, user=user, password=password)
    try:
        cursor = conn.cursor()
        # First create database
        cursor.execute(
            "CREATE DATABASE IF NOT EXISTS jpnd_auto_parts "
            "CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
        )
        cursor.execute("USE jpnd_auto_parts")
        # Then run remaining statements (skip CREATE DATABASE and USE)
        for stmt in statements:
            stmt = stmt.strip()
            if stmt and "CREATE DATABASE" not in stmt.upper() and "USE " not in stmt.upper()[:5]:
                try:
                    cursor.execute(stmt)
                except Exception as ex:
                    if "already exists" not in str(ex).lower():
                        raise ex
        conn.commit()
        print("Database and tables created successfully.")
    except Exception as e:
        print(f"Error: {e}")
        sys.exit(1)
    finally:
        conn.close()

if __name__ == "__main__":
    main()
