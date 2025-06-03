"""Módulo para criar produtores."""

from datetime import datetime
from sqlalchemy.orm import Session

from src.models.farmer import Farmer
from src.models.schemas import ProdutorCreate
from src.use_cases.produtor.base import ProdutorUseCase
from src.utils.validators import validar_cpf, validar_cnpj


class CriarProdutorUseCase(ProdutorUseCase):
    """Caso de uso para criar um produtor."""

    def execute(self, produtor: ProdutorCreate) -> Farmer:
        """Executa o caso de uso.

        Args:
            produtor: Dados do produtor a ser criado.

        Returns:
            Produtor criado.

        Raises:
            ValueError: Se o documento for inválido.
        """
        # Remove caracteres não numéricos do documento
        documento = "".join(filter(str.isdigit, produtor.documento))

        # Valida CPF ou CNPJ
        if len(documento) == 11:
            if not validar_cpf(documento):
                raise ValueError("CPF inválido")
        elif len(documento) == 14:
            if not validar_cnpj(documento):
                raise ValueError("CNPJ inválido")
        else:
            raise ValueError("Documento deve ter 11 dígitos (CPF) ou 14 dígitos (CNPJ)")

        db_produtor = Farmer(
            documento=documento,
            nome=produtor.nome,
            data_criacao=datetime.utcnow(),
            data_atualizacao=datetime.utcnow(),
        )

        self.db.add(db_produtor)
        self.db.commit()
        self.db.refresh(db_produtor)

        return db_produtor
