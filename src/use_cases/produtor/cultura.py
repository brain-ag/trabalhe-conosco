"""Caso de uso para gerenciamento de culturas de produtores."""

from datetime import datetime
from sqlalchemy.orm import Session
from src.models.property import Property
from src.models.crop import Crop
from src.models.schemas import CulturaCreate


class AdicionarCulturaUseCase:
    """Caso de uso para adição de culturas."""

    def __init__(self, db: Session):
        self.db = db

    def execute(self, propriedade_id: int, cultura: CulturaCreate) -> Crop:
        """Adiciona uma cultura a uma propriedade.

        Args:
            propriedade_id: ID da propriedade.
            cultura: Dados da cultura a ser adicionada.

        Returns:
            Cultura adicionada.

        Raises:
            ValueError: Se a propriedade não for encontrada.
            ValueError: Se a área da cultura exceder a área agrícola disponível.
        """
        propriedade = (
            self.db.query(Property).filter(Property.id == propriedade_id).first()
        )
        if not propriedade:
            raise ValueError("Propriedade não encontrada")

        # Verifica se a área da cultura excede a área agrícola disponível
        if cultura.area > propriedade.area_agricultavel:
            raise ValueError("Área da cultura excede a área agrícola disponível")

        nova_cultura = Crop(
            nome=cultura.nome,
            area=cultura.area,
            ano_safra=cultura.ano_safra,
            propriedade_id=propriedade_id,
        )

        self.db.add(nova_cultura)
        self.db.commit()
        self.db.refresh(nova_cultura)

        return nova_cultura
