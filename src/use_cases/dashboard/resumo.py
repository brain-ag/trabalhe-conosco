"""Caso de uso para obtenção do resumo do dashboard."""

from sqlalchemy.orm import Session
from sqlalchemy import func

from src.models.property import Property
from src.models.crop import Crop
from src.models.schemas import DashboardResumo


class ObterResumoUseCase:
    def __init__(self, db: Session):
        self.db = db

    def execute(self) -> DashboardResumo:
        """Obtém um resumo das estatísticas do sistema."""
        # Total de propriedades
        total_propriedades = self.db.query(func.count(Property.id)).scalar()

        # Total de área em hectares
        total_area = self.db.query(func.sum(Property.area_total)).scalar() or 0

        # Distribuição por estado
        estados = (
            self.db.query(Property.estado, func.count(Property.id).label("total"))
            .group_by(Property.estado)
            .all()
        )
        distribuicao_estados = {estado: total for estado, total in estados}

        # Distribuição de culturas
        culturas = (
            self.db.query(Crop.nome, func.sum(Crop.area).label("area_total"))
            .group_by(Crop.nome)
            .all()
        )
        distribuicao_culturas = {nome: area for nome, area in culturas}

        # Distribuição de uso do solo
        area_agricultavel = (
            self.db.query(func.sum(Property.area_agricultavel)).scalar() or 0
        )
        area_vegetacao = self.db.query(func.sum(Property.area_vegetacao)).scalar() or 0
        distribuicao_uso_solo = {
            "area_agricultavel": area_agricultavel,
            "area_vegetacao": area_vegetacao,
        }

        return DashboardResumo(
            total_propriedades=total_propriedades,
            area_total_hectares=total_area,
            distribuicao_estados=distribuicao_estados,
            distribuicao_culturas=distribuicao_culturas,
            distribuicao_uso_solo=distribuicao_uso_solo,
        )
