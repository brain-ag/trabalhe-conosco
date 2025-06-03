from sqlalchemy import Column, Integer, String, DateTime
from datetime import datetime
from src.repositories.database import Base


class User(Base):
    """Modelo de domínio para Usuário."""

    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True)
    password = Column(String)  # Será armazenado como hash
    role = Column(String, default="user")  # user, admin
    data_criacao = Column(DateTime, default=datetime.utcnow)
    data_atualizacao = Column(
        DateTime, default=datetime.utcnow, onupdate=datetime.utcnow
    )
