"""Módulo para deletar produtores."""

from sqlalchemy.orm import Session

from src.use_cases.produtor.base import ProdutorUseCase


class DeletarProdutorUseCase(ProdutorUseCase):
    """Caso de uso para deletar um produtor."""

    def execute(self, produtor_id: int) -> bool:
        """Executa o caso de uso.

        Args:
            produtor_id: ID do produtor.

        Returns:
            True se o produtor foi deletado.

        Raises:
            ValueError: Se o produtor não for encontrado.
        """
        db_produtor = self.obter_produtor(produtor_id)
        if not db_produtor:
            raise ValueError("Produtor não encontrado")

        self.db.delete(db_produtor)
        self.db.commit()
        return True
