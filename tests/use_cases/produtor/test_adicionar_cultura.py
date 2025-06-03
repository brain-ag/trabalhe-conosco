"""Testes para o caso de uso de adicionar cultura."""

import pytest
from datetime import datetime
from sqlalchemy.orm import Session
from unittest.mock import MagicMock

from src.models.farmer import Farmer
from src.models.property import Property
from src.models.crop import Crop
from src.models.schemas import CulturaCreate
from src.use_cases.produtor.cultura import AdicionarCulturaUseCase


@pytest.fixture
def db_session():
    """Fixture para criar uma sessão mock do banco de dados."""
    return MagicMock()


@pytest.fixture
def use_case(db_session):
    """Fixture para criar o caso de uso."""
    return AdicionarCulturaUseCase(db_session)


@pytest.fixture
def propriedade(db_session):
    """Fixture para criar uma propriedade de teste."""
    propriedade = Property(
        id=1,
        nome="Fazenda Teste",
        area_total=100.0,
        area_agricultavel=80.0,
        area_vegetacao=20.0,
        estado="SP",
        cidade="São Paulo",
        produtor_id=1,
    )
    db_session.query.return_value.filter.return_value.first.return_value = propriedade
    return propriedade


def test_adicionar_cultura_sucesso(use_case, db_session, propriedade):
    """Testa a adição bem-sucedida de uma cultura."""
    # Arrange
    cultura_data = CulturaCreate(nome="Soja", area=50.0, ano_safra=2024)

    # Act
    cultura = use_case.execute(propriedade.id, cultura_data)

    # Assert
    assert cultura is not None
    assert cultura.nome == "Soja"
    assert cultura.ano_safra == 2024
    assert cultura.area == 50.0
    assert cultura.propriedade_id == propriedade.id
    db_session.add.assert_called_once()
    db_session.commit.assert_called_once()
    db_session.refresh.assert_called_once()


def test_adicionar_cultura_propriedade_nao_encontrada(use_case, db_session):
    """Testa o erro quando a propriedade não é encontrada."""
    # Arrange
    db_session.query.return_value.filter.return_value.first.return_value = None
    cultura_data = CulturaCreate(nome="Soja", area=50.0, ano_safra=2024)

    # Act & Assert
    with pytest.raises(ValueError, match="Propriedade não encontrada"):
        use_case.execute(999, cultura_data)

    db_session.add.assert_not_called()
    db_session.commit.assert_not_called()


def test_adicionar_cultura_area_excede_limite(use_case, db_session, propriedade):
    """Testa o erro quando a área da cultura excede a área agrícola disponível."""
    # Arrange
    cultura_data = CulturaCreate(
        nome="Soja",
        area=100.0,  # Área maior que a área agricultável (80.0)
        ano_safra=2024,
    )

    # Act & Assert
    with pytest.raises(
        ValueError, match="Área da cultura excede a área agrícola disponível"
    ):
        use_case.execute(propriedade.id, cultura_data)

    db_session.add.assert_not_called()
    db_session.commit.assert_not_called()
