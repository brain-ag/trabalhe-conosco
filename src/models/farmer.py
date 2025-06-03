from sqlalchemy import Column, Integer, String, DateTime
from sqlalchemy.orm import relationship
from datetime import datetime

from src.repositories.database import Base


class Farmer(Base):
    """Modelo de domínio para Produtor."""

    __tablename__ = "farmers"

    id = Column(Integer, primary_key=True, index=True)
    documento = Column(String, unique=True, index=True)  # CPF or CNPJ
    nome = Column(String)
    data_criacao = Column(DateTime, default=datetime.utcnow)
    data_atualizacao = Column(
        DateTime, default=datetime.utcnow, onupdate=datetime.utcnow
    )

    # Relacionamentos
    propriedades = relationship("Property", back_populates="produtor")
