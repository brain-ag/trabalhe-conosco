"""Caso de uso para gerenciamento de propriedades de produtores."""

from datetime import datetime
from sqlalchemy.orm import Session
from src.models.farmer import Farmer
from src.models.property import Property
from src.models.schemas import PropriedadeCreate


class AdicionarPropriedadeUseCase:
    """Caso de uso para adição de propriedades."""

    def __init__(self, db: Session):
        self.db = db

    def execute(self, produtor_id: int, propriedade: PropriedadeCreate) -> Property:
        """Adiciona uma propriedade a um produtor.

        Args:
            produtor_id: ID do produtor.
            propriedade: Dados da propriedade a ser adicionada.

        Returns:
            Propriedade adicionada.

        Raises:
            ValueError: Se o produtor não for encontrado ou se as áreas forem inválidas.
        """
        # Valida o produtor
        produtor = self.db.query(Farmer).filter(Farmer.id == produtor_id).first()
        if not produtor:
            raise ValueError("Produtor não encontrado")

        # Valida a área agricultável primeiro
        if propriedade.area_agricultavel > propriedade.area_total:
            raise ValueError("Área agricultável não pode ser maior que área total")

        # Valida a área de vegetação
        if propriedade.area_vegetacao > propriedade.area_total:
            raise ValueError("Área de vegetação não pode ser maior que área total")

        # Valida a soma das áreas
        soma_areas = propriedade.area_agricultavel + propriedade.area_vegetacao
        if soma_areas > propriedade.area_total:
            raise ValueError("Soma das áreas não pode ultrapassar área total")

        nova_propriedade = Property(
            nome=propriedade.nome,
            cidade=propriedade.cidade,
            estado=propriedade.estado,
            area_total=propriedade.area_total,
            area_agricultavel=propriedade.area_agricultavel,
            area_vegetacao=propriedade.area_vegetacao,
            produtor_id=produtor_id,
        )

        self.db.add(nova_propriedade)
        self.db.commit()
        self.db.refresh(nova_propriedade)

        return nova_propriedade
