"""Módulo para atualizar produtores."""

from datetime import datetime
from sqlalchemy.orm import Session

from src.models.farmer import Farmer
from src.models.schemas import ProdutorCreate
from src.use_cases.produtor.base import ProdutorUseCase
from src.utils.validators import validar_cpf


class AtualizarProdutorUseCase(ProdutorUseCase):
    """Caso de uso para atualizar um produtor."""

    def execute(self, produtor_id: int, produtor: ProdutorCreate) -> Farmer:
        """Executa o caso de uso.

        Args:
            produtor_id: ID do produtor.
            produtor: Dados do produtor a ser atualizado.

        Returns:
            Produtor atualizado.

        Raises:
            ValueError: Se o produtor não for encontrado ou se o CPF for inválido.
        """
        db_produtor = self.obter_produtor(produtor_id)
        if not db_produtor:
            raise ValueError("Produtor não encontrado")

        # Remove caracteres não numéricos do documento
        documento = "".join(filter(str.isdigit, produtor.documento))

        # Valida CPF se for um CPF (11 dígitos)
        if len(documento) == 11 and not validar_cpf(documento):
            raise ValueError("CPF inválido")

        db_produtor.documento = documento
        db_produtor.nome = produtor.nome
        db_produtor.data_atualizacao = datetime.utcnow()

        self.db.commit()
        self.db.refresh(db_produtor)
        return db_produtor
