"""Check database config - run: python check_config.py"""
import os
os.chdir(os.path.dirname(os.path.abspath(__file__)))

from app.config import get_settings

s = get_settings()
url = s.get_database_url()
# Mask password in output
if ":" in url and "@" in url:
    parts = url.split("@")
    user_part = parts[0]
    if ":" in user_part:
        user = user_part.split("//")[1].split(":")[0]
        pass_len = len(user_part.split(":")[-1]) if ":" in user_part else 0
        masked = "mysql+pymysql://" + user + ":" + ("*" * min(pass_len, 8)) + "@" + parts[1]
    else:
        masked = url
else:
    masked = url

print("DATABASE_URL (masked):", masked)
pwd = s._get_password()
print("MYSQL_PASSWORD loaded:", "YES" if pwd else "NO")
print("MYSQL_PASSWORD length:", len(pwd))
print("MYSQL_USER:", s.MYSQL_USER)
print("MYSQL_HOST:", s.MYSQL_HOST)
print("MYSQL_DATABASE:", s.MYSQL_DATABASE)
print("DATABASE_URL (from .env):", "SET" if s.DATABASE_URL else "NOT SET")
print("")
if not pwd:
    print(">>> FIX: Add MYSQL_PASSWORD=your_mysql_password to backend/.env <<<")
