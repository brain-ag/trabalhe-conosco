from sqlalchemy import Column, Integer, String, Float, ForeignKey, DateTime
from sqlalchemy.orm import relationship
from datetime import datetime

from src.repositories.database import Base


class Crop(Base):
    """Modelo de domínio para Cultura."""

    __tablename__ = "crops"

    id = Column(Integer, primary_key=True, index=True)
    nome = Column(String)
    area = Column(Float)
    ano_safra = Column(Integer)
    propriedade_id = Column(Integer, ForeignKey("properties.id"))
    data_criacao = Column(DateTime, default=datetime.utcnow)
    data_atualizacao = Column(
        DateTime, default=datetime.utcnow, onupdate=datetime.utcnow
    )

    # Relacionamentos
    propriedade = relationship("Property", back_populates="culturas")
