"""Módulo para obter produtores."""

from typing import List, Optional
from sqlalchemy.orm import Session

from src.models.farmer import Farmer
from src.models.schemas import ProdutorCreate
from src.use_cases.produtor.base import ProdutorUseCase


class ObterProdutorUseCase(ProdutorUseCase):
    """Caso de uso para obter um produtor."""

    def execute(self, produtor_id: int) -> Optional[Farmer]:
        """Executa o caso de uso.

        Args:
            produtor_id: ID do produtor.

        Returns:
            Produtor encontrado ou None.
        """
        return self.obter_produtor(produtor_id)


class ListarProdutoresUseCase(ProdutorUseCase):
    """Caso de uso para listar produtores."""

    def execute(self) -> List[Farmer]:
        """Executa o caso de uso.

        Returns:
            Lista de produtores.
        """
        return self.listar_produtores()
