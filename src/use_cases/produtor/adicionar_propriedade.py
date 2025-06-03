"""Módulo para adicionar propriedades."""

from typing import Optional
from sqlalchemy.orm import Session

from src.models.farmer import Farmer
from src.models.property import Property
from src.models.schemas import PropriedadeCreate
from src.use_cases.produtor.base import ProdutorUseCase


class AdicionarPropriedadeUseCase(ProdutorUseCase):
    """Caso de uso para adicionar uma propriedade."""

    def execute(
        self, produtor_id: int, propriedade: PropriedadeCreate
    ) -> Optional[Property]:
        """Executa o caso de uso.

        Args:
            produtor_id: ID do produtor.
            propriedade: Dados da propriedade a ser adicionada.

        Returns:
            Propriedade adicionada ou None se o produtor não for encontrado.

        Raises:
            ValueError: Se o produtor não for encontrado.
        """
        return self.adicionar_propriedade(produtor_id, propriedade)
