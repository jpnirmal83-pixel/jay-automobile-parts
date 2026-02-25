"""Application configuration."""
from pathlib import Path
from urllib.parse import quote_plus
from pydantic_settings import BaseSettings
from functools import lru_cache
from typing import Optional

# .env is in backend/ folder (parent of app/)
_ENV_PATH = Path(__file__).resolve().parent.parent / ".env"


class Settings(BaseSettings):
    """Application settings loaded from environment."""
    
    APP_NAME: str = "JPND Auto Parts"
    DEBUG: bool = False
    
    # Database - use either DATABASE_URL or MYSQL_* vars
    DATABASE_URL: Optional[str] = None
    MYSQL_HOST: str = "localhost"
    MYSQL_PORT: int = 3306
    MYSQL_USER: str = "root"
    MYSQL_PASSWORD: str = ""
    MYSQL_DATABASE: str = "jpnd_auto_parts"
    # Aliases (check env for common names)
    DB_PASSWORD: Optional[str] = None
    MYSQL_ROOT_PASSWORD: Optional[str] = None
    
    # JWT
    SECRET_KEY: str = "your-super-secret-key-change-in-production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # 24 hours
    
    # Shop details (for invoices)
    SHOP_NAME: str = "JPND Auto Parts"
    SHOP_GST_NUMBER: str = "29XXXXX1234X1Z5"
    SHOP_ADDRESS: str = "123, Main Road, City - 560001"
    SHOP_PHONE: str = "+91 9876543210"
    SHOP_STATE_CODE: str = "29"  # Karnataka
    
    class Config:
        env_file = str(_ENV_PATH)
        env_file_encoding = "utf-8"
        extra = "ignore"

    def _get_password(self) -> str:
        """Get password from any supported env var."""
        for p in (self.MYSQL_PASSWORD, self.DB_PASSWORD, self.MYSQL_ROOT_PASSWORD):
            if p and str(p).strip():
                return str(p).strip()
        return ""

    def get_database_url(self) -> str:
        """Build DATABASE_URL from settings, with proper password encoding."""
        password = self._get_password()
        # Prefer MYSQL_* vars if password is set
        if password:
            password = quote_plus(password)
            return (
                f"mysql+pymysql://{self.MYSQL_USER}:{password}"
                f"@{self.MYSQL_HOST}:{self.MYSQL_PORT}/{self.MYSQL_DATABASE}"
            )
        if self.DATABASE_URL and "mysql" in str(self.DATABASE_URL):
            return self.DATABASE_URL
        password = quote_plus(self._get_password()) if self._get_password() else ""
        return (
            f"mysql+pymysql://{self.MYSQL_USER}:{password}"
            f"@{self.MYSQL_HOST}:{self.MYSQL_PORT}/{self.MYSQL_DATABASE}"
        )


@lru_cache()
def get_settings() -> Settings:
    """Get cached settings instance."""
    return Settings()
