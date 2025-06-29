from abc import ABC, abstractmethod
from typing import List, Optional
from src.core.domain.produtor_agregado import ProdutorAgregado

class IProdutorRepository(ABC):
    """
    Interface (Port) para repositório de Produtor.
    """
    @abstractmethod
    def adicionar(self, produtor: ProdutorAgregado) -> ProdutorAgregado:
        pass

    @abstractmethod
    def editar(self, produtor: ProdutorAgregado) -> ProdutorAgregado:
        pass

    @abstractmethod
    def excluir(self, produtor_id: int) -> None:
        pass

    @abstractmethod
    def buscar_por_id(self, produtor_id: int) -> Optional[ProdutorAgregado]:
        pass

    @abstractmethod
    def listar(self) -> List[ProdutorAgregado]:
        pass
