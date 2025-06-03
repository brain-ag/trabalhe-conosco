from sqlalchemy import Column, Integer, String, Float, ForeignKey, DateTime
from sqlalchemy.orm import relationship
from datetime import datetime

from src.repositories.database import Base


class Property(Base):
    """Modelo de domínio para Propriedade."""

    __tablename__ = "properties"

    id = Column(Integer, primary_key=True, index=True)
    nome = Column(String)
    area_total = Column(Float)
    area_agricultavel = Column(Float)
    area_vegetacao = Column(Float)
    estado = Column(String)
    cidade = Column(String)
    produtor_id = Column(Integer, ForeignKey("farmers.id"))
    data_criacao = Column(DateTime, default=datetime.utcnow)
    data_atualizacao = Column(
        DateTime, default=datetime.utcnow, onupdate=datetime.utcnow
    )

    # Relacionamentos
    produtor = relationship("Farmer", back_populates="propriedades")
    culturas = relationship("Crop", back_populates="propriedade")
