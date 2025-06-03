"""Schemas Pydantic para validação de dados."""

from datetime import datetime
from typing import List, Optional

from pydantic import (
    BaseModel,
    Field,
    field_validator,
    ConfigDict,
    ValidationInfo,
    EmailStr,
    constr,
)


class CulturaBase(BaseModel):
    """Schema base para culturas."""

    nome: str = Field(..., description="Nome da cultura")
    ano_safra: int = Field(..., description="Ano da safra")
    area: float = Field(..., description="Área plantada em hectares")


class CulturaCreate(CulturaBase):
    """Schema para criação de culturas."""

    pass


class Cultura(CulturaBase):
    """Schema completo de culturas."""

    id: int
    propriedade_id: int
    data_criacao: datetime
    data_atualizacao: datetime

    model_config = ConfigDict(from_attributes=True)


class PropriedadeBase(BaseModel):
    """Schema base para propriedades."""

    nome: str = Field(..., description="Nome da propriedade")
    cidade: str = Field(..., description="Cidade")
    estado: str = Field(..., description="Estado")
    area_total: float = Field(..., description="Área total em hectares")
    area_agricultavel: float = Field(..., description="Área agricultável em hectares")
    area_vegetacao: float = Field(..., description="Área de vegetação em hectares")

    @field_validator("area_agricultavel")
    @classmethod
    def validar_area_agricultavel(cls, v: float, info: ValidationInfo) -> float:
        """Valida se a área agricultável não ultrapassa a área total."""
        if "area_total" in info.data and v > info.data["area_total"]:
            raise ValueError("Área agricultável não pode ser maior que área total")
        return v

    @field_validator("area_vegetacao")
    @classmethod
    def validar_area_vegetacao(cls, v: float, info: ValidationInfo) -> float:
        """Valida se a área de vegetação não ultrapassa a área total."""
        if "area_total" in info.data and v > info.data["area_total"]:
            raise ValueError("Área de vegetação não pode ser maior que área total")
        return v

    @field_validator("area_total")
    @classmethod
    def validar_soma_areas(cls, v: float, info: ValidationInfo) -> float:
        """Valida se a soma das áreas não ultrapassa a área total."""
        if "area_agricultavel" in info.data and "area_vegetacao" in info.data:
            soma = info.data["area_agricultavel"] + info.data["area_vegetacao"]
            if soma > v:
                raise ValueError("Soma das áreas não pode ultrapassar área total")
        return v


class PropriedadeCreate(PropriedadeBase):
    """Schema para criação de propriedades."""

    pass


class Propriedade(PropriedadeBase):
    """Schema completo de propriedades."""

    id: int
    produtor_id: int
    culturas: List[Cultura] = []
    data_criacao: datetime
    data_atualizacao: datetime

    model_config = ConfigDict(from_attributes=True)


class ProdutorBase(BaseModel):
    """Schema base para produtores."""

    documento: str = Field(..., description="CPF ou CNPJ do produtor")
    nome: str = Field(..., description="Nome do produtor")

    @field_validator("documento")
    @classmethod
    def validar_documento(cls, v: str) -> str:
        """Valida o formato do documento (CPF/CNPJ)."""
        # Remove caracteres não numéricos
        doc = "".join(filter(str.isdigit, v))
        if len(doc) not in [11, 14]:
            raise ValueError("Documento deve ter 11 dígitos (CPF) ou 14 dígitos (CNPJ)")
        return doc


class ProdutorCreate(ProdutorBase):
    """Schema para criação de produtores."""

    pass


class Produtor(ProdutorBase):
    """Schema completo de produtores."""

    id: int
    propriedades: List[Propriedade] = []
    data_criacao: datetime
    data_atualizacao: datetime

    model_config = ConfigDict(from_attributes=True)


class DashboardResumo(BaseModel):
    """Schema para resumo do dashboard."""

    total_propriedades: int = Field(
        ..., description="Total de propriedades cadastradas"
    )
    area_total_hectares: float = Field(..., description="Área total em hectares")
    distribuicao_estados: dict = Field(..., description="Distribuição por estado")
    distribuicao_culturas: dict = Field(..., description="Distribuição por cultura")
    distribuicao_uso_solo: dict = Field(..., description="Distribuição por uso do solo")


class UserBase(BaseModel):
    """Schema base para usuário."""

    email: EmailStr


class UserCreate(UserBase):
    """Schema para criação de usuário."""

    password: constr(min_length=8)


class UserLogin(UserBase):
    """Schema para login de usuário."""

    password: str


class Token(BaseModel):
    """Schema para token de acesso."""

    access_token: str
    token_type: str


class TokenData(BaseModel):
    """Schema para dados do token."""

    email: Optional[str] = None
    role: Optional[str] = None


class User(UserBase):
    """Schema para usuário."""

    id: int
    is_active: bool
    role: str
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
