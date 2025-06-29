from abc import ABC, abstractmethod
from typing import Any

class IValidadorDocumentoService(ABC):
    """
    Interface para serviço de validação de CPF/CNPJ.
    """
    @abstractmethod
    def validar(self, documento: str) -> bool:
        pass

class IValidadorAreaService(ABC):
    """
    Interface para serviço de validação de áreas.
    """
    @abstractmethod
    def validar(self, area_total: float, area_agricultavel: float, area_vegetacao: float) -> bool:
        pass
