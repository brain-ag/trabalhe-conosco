"""Testes unitários para o caso de uso de adição de propriedades."""

import pytest
from unittest.mock import MagicMock

from src.models.farmer import Farmer
from src.models.property import Property
from src.models.schemas import PropriedadeCreate
from src.use_cases.produtor import AdicionarPropriedadeUseCase
from sqlalchemy.orm import Session


@pytest.fixture
def db_session():
    """Fixture para sessão do banco de dados."""
    return MagicMock()


@pytest.fixture
def use_case(db_session):
    """Fixture para o caso de uso."""
    return AdicionarPropriedadeUseCase(db_session)


def test_adicionar_propriedade_sucesso(use_case, db_session):
    """Testa a adição de uma propriedade com sucesso."""
    # Arrange
    produtor_id = 1
    mock_produtor = Farmer(id=produtor_id, documento="12345678900", nome="João Silva")
    db_session.query.return_value.filter.return_value.first.return_value = mock_produtor

    nova_propriedade = PropriedadeCreate(
        nome="Fazenda São João",
        area_total=100.0,
        area_agricultavel=80.0,
        area_vegetacao=20.0,
        estado="SP",
        cidade="São Paulo",
    )

    # Act
    result = use_case.execute(produtor_id, nova_propriedade)

    # Assert
    assert isinstance(result, Property)
    assert result.nome == "Fazenda São João"
    assert result.area_total == 100.0
    assert result.area_agricultavel == 80.0
    assert result.area_vegetacao == 20.0
    assert result.estado == "SP"
    assert result.cidade == "São Paulo"
    assert result.produtor_id == produtor_id

    db_session.add.assert_called_once()
    db_session.commit.assert_called_once()
    db_session.refresh.assert_called_once()


def test_adicionar_propriedade_produtor_inexistente(use_case, db_session):
    """Testa a adição de uma propriedade para um produtor inexistente."""
    # Arrange
    produtor_id = 999
    db_session.query.return_value.filter.return_value.first.return_value = None

    nova_propriedade = PropriedadeCreate(
        nome="Fazenda São João",
        area_total=100.0,
        area_agricultavel=80.0,
        area_vegetacao=20.0,
        estado="SP",
        cidade="São Paulo",
    )

    # Act & Assert
    with pytest.raises(ValueError, match="Produtor não encontrado"):
        use_case.execute(produtor_id, nova_propriedade)

    db_session.add.assert_not_called()
    db_session.commit.assert_not_called()


def test_adicionar_propriedade_area_agricultavel_invalida(use_case, db_session):
    """Testa a adição de uma propriedade com área agricultável maior que a área total."""
    # Arrange
    produtor_id = 1
    mock_produtor = Farmer(id=produtor_id, documento="12345678900", nome="João Silva")
    db_session.query.return_value.filter.return_value.first.return_value = mock_produtor

    # Act & Assert
    with pytest.raises(
        ValueError, match="Área agricultável não pode ser maior que área total"
    ):
        PropriedadeCreate(
            nome="Fazenda São João",
            area_total=100.0,
            area_agricultavel=110.0,  # Área agrícola maior que total
            area_vegetacao=20.0,
            estado="SP",
            cidade="São Paulo",
        )


def test_adicionar_propriedade_area_vegetacao_invalida(use_case, db_session):
    """Testa a adição de uma propriedade com área de vegetação maior que a área total."""
    # Arrange
    produtor_id = 1
    mock_produtor = Farmer(id=produtor_id, documento="12345678900", nome="João Silva")
    db_session.query.return_value.filter.return_value.first.return_value = mock_produtor

    # Act & Assert
    with pytest.raises(
        ValueError, match="Área de vegetação não pode ser maior que área total"
    ):
        PropriedadeCreate(
            nome="Fazenda São João",
            area_total=100.0,
            area_agricultavel=80.0,
            area_vegetacao=110.0,  # Área de vegetação maior que total
            estado="SP",
            cidade="São Paulo",
        )
