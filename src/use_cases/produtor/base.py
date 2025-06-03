"""Módulo base para casos de uso de produtores."""

from typing import List, Optional
from datetime import datetime
from sqlalchemy.orm import Session

from src.models.farmer import Farmer
from src.models.property import Property
from src.models.crop import Crop
from src.models.schemas import ProdutorCreate, PropriedadeCreate, CulturaCreate


class ProdutorUseCase:
    """Classe para casos de uso de produtores."""

    def __init__(self, db: Session):
        """Inicializa o caso de uso.

        Args:
            db: Sessão do banco de dados.
        """
        self.db = db

    def criar_produtor(self, produtor: ProdutorCreate) -> Farmer:
        """Cria um novo produtor."""
        db_produtor = Farmer(documento=produtor.documento, nome=produtor.nome)
        self.db.add(db_produtor)
        self.db.commit()
        self.db.refresh(db_produtor)
        return db_produtor

    def obter_produtor(self, produtor_id: int) -> Optional[Farmer]:
        """Obtém um produtor pelo ID."""
        return self.db.query(Farmer).filter(Farmer.id == produtor_id).first()

    def listar_produtores(self) -> List[Farmer]:
        """Lista todos os produtores."""
        return self.db.query(Farmer).all()

    def atualizar_produtor(
        self, produtor_id: int, produtor: ProdutorCreate
    ) -> Optional[Farmer]:
        """Atualiza um produtor existente."""
        db_produtor = self.obter_produtor(produtor_id)
        if not db_produtor:
            return None

        db_produtor.documento = produtor.documento
        db_produtor.nome = produtor.nome
        db_produtor.data_atualizacao = datetime.utcnow()

        self.db.commit()
        self.db.refresh(db_produtor)
        return db_produtor

    def deletar_produtor(self, produtor_id: int) -> bool:
        """Deleta um produtor."""
        db_produtor = self.obter_produtor(produtor_id)
        if not db_produtor:
            return False

        self.db.delete(db_produtor)
        self.db.commit()
        return True

    def adicionar_propriedade(
        self, produtor_id: int, propriedade: PropriedadeCreate
    ) -> Optional[Property]:
        """Adiciona uma propriedade a um produtor."""
        db_produtor = self.obter_produtor(produtor_id)
        if not db_produtor:
            raise ValueError("Produtor não encontrado")

        db_propriedade = Property(
            nome=propriedade.nome,
            area_total=propriedade.area_total,
            area_agricultavel=propriedade.area_agricultavel,
            area_vegetacao=propriedade.area_vegetacao,
            estado=propriedade.estado,
            cidade=propriedade.cidade,
            produtor_id=produtor_id,
        )

        self.db.add(db_propriedade)
        self.db.commit()
        self.db.refresh(db_propriedade)
        return db_propriedade

    def adicionar_cultura(
        self, produtor_id: int, propriedade_id: int, cultura: CulturaCreate
    ) -> Optional[Farmer]:
        """Adiciona uma cultura a uma propriedade."""
        db_produtor = self.obter_produtor(produtor_id)
        if not db_produtor:
            return None

        db_propriedade = (
            self.db.query(Property)
            .filter(Property.id == propriedade_id, Property.produtor_id == produtor_id)
            .first()
        )

        if not db_propriedade:
            return None

        db_cultura = Crop(
            nome=cultura.nome,
            area=cultura.area,
            ano_safra=int(cultura.ano_safra),
            propriedade_id=propriedade_id,
        )

        self.db.add(db_cultura)
        self.db.commit()
        self.db.refresh(db_produtor)
        return db_produtor
