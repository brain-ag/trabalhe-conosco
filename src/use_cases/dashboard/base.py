"""Módulo base para casos de uso do dashboard."""

from sqlalchemy.orm import Session


class BaseDashboardUseCase:
    """Classe base para casos de uso do dashboard."""

    def __init__(self, db: Session):
        """Inicializa o caso de uso.

        Args:
            db: Sessão do banco de dados.
        """
        self.db = db
