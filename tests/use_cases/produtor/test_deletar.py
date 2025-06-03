"""Testes unitários para o caso de uso de deleção de produtores."""

import pytest
from unittest.mock import MagicMock

from src.models.farmer import Farmer
from src.use_cases.produtor.deletar import DeletarProdutorUseCase


@pytest.fixture
def db_session():
    """Fixture para sessão do banco de dados."""
    return MagicMock()


@pytest.fixture
def use_case(db_session):
    """Fixture para o caso de uso."""
    return DeletarProdutorUseCase(db_session)


def test_deletar_produtor_sucesso(use_case, db_session):
    """Testa a deleção de um produtor com sucesso."""
    # Arrange
    produtor_id = 1
    mock_produtor = Farmer(id=produtor_id, documento="12345678900", nome="João Silva")
    db_session.query.return_value.filter.return_value.first.return_value = mock_produtor

    # Act
    use_case.execute(produtor_id)

    # Assert
    db_session.delete.assert_called_once_with(mock_produtor)
    db_session.commit.assert_called_once()


def test_deletar_produtor_inexistente(use_case, db_session):
    """Testa a deleção de um produtor inexistente."""
    # Arrange
    produtor_id = 999
    db_session.query.return_value.filter.return_value.first.return_value = None

    # Act & Assert
    with pytest.raises(ValueError, match="Produtor não encontrado"):
        use_case.execute(produtor_id)

    db_session.delete.assert_not_called()
    db_session.commit.assert_not_called()
