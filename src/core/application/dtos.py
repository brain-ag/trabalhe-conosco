from pydantic import BaseModel, constr
from typing import List, Optional

class FazendaDTO(BaseModel):
    id: Optional[int]
    nome: str
    cidade: str
    estado: str
    area_total: float
    area_agricultavel: float
    area_vegetacao: float
    culturas: Optional[List[str]] = []

class ProdutorCreateDTO(BaseModel):
    nome: str
    documento: constr(min_length=11, max_length=14)
    fazendas: Optional[List[FazendaDTO]] = []

class ProdutorResponseDTO(BaseModel):
    id: int
    nome: str
    documento: str
    fazendas: List[FazendaDTO]
