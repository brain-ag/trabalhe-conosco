"""Testes unitários para os casos de uso de obtenção de produtores."""

import pytest
from unittest.mock import MagicMock

from src.models.farmer import Farmer
from src.use_cases.produtor.obter import ObterProdutorUseCase, ListarProdutoresUseCase


@pytest.fixture
def db_session():
    """Fixture para sessão do banco de dados."""
    return MagicMock()


@pytest.fixture
def obter_use_case(db_session):
    """Fixture para o caso de uso de obtenção."""
    return ObterProdutorUseCase(db_session)


@pytest.fixture
def listar_use_case(db_session):
    """Fixture para o caso de uso de listagem."""
    return ListarProdutoresUseCase(db_session)


def test_obter_produtor_existente(obter_use_case, db_session):
    """Testa a obtenção de um produtor existente."""
    # Arrange
    produtor_id = 1
    mock_produtor = Farmer(id=produtor_id, documento="12345678900", nome="João Silva")
    db_session.query.return_value.filter.return_value.first.return_value = mock_produtor

    # Act
    result = obter_use_case.execute(produtor_id)

    # Assert
    assert result == mock_produtor
    db_session.query.assert_called_once_with(Farmer)


def test_obter_produtor_inexistente(obter_use_case, db_session):
    """Testa a obtenção de um produtor inexistente."""
    # Arrange
    produtor_id = 999
    db_session.query.return_value.filter.return_value.first.return_value = None

    # Act
    result = obter_use_case.execute(produtor_id)

    # Assert
    assert result is None


def test_listar_produtores(listar_use_case, db_session):
    """Testa a listagem de produtores."""
    # Arrange
    mock_produtores = [
        Farmer(id=1, documento="12345678900", nome="João Silva"),
        Farmer(id=2, documento="98765432100", nome="Maria Santos"),
    ]
    db_session.query.return_value.all.return_value = mock_produtores

    # Act
    result = listar_use_case.execute()

    # Assert
    assert result == mock_produtores
    assert len(result) == 2
    db_session.query.assert_called_once_with(Farmer)


def test_listar_produtores_vazio(listar_use_case, db_session):
    """Testa a listagem de produtores quando não há nenhum."""
    # Arrange
    db_session.query.return_value.all.return_value = []

    # Act
    result = listar_use_case.execute()

    # Assert
    assert result == []
    assert len(result) == 0
