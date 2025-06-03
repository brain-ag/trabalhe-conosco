"""Testes para o caso de uso de atualização de produtores."""

import pytest
from datetime import datetime
from unittest.mock import MagicMock, patch

from src.models.farmer import Farmer
from src.models.schemas import ProdutorCreate
from src.use_cases.produtor.atualizar import AtualizarProdutorUseCase


@pytest.fixture
def db_session():
    """Fixture que fornece uma sessão do banco de dados mockada."""
    return MagicMock()


@pytest.fixture
def use_case(db_session):
    """Fixture que fornece uma instância do caso de uso."""
    return AtualizarProdutorUseCase(db_session)


def test_atualizar_produtor_sucesso(use_case, db_session):
    """Testa a atualização de um produtor com sucesso."""
    # Arrange
    produtor_id = 1
    mock_produtor = Farmer(id=produtor_id, documento="12345678900", nome="João Silva")
    db_session.query.return_value.filter.return_value.first.return_value = mock_produtor

    produtor_data = ProdutorCreate(
        documento="98765432100", nome="João Silva Atualizado"
    )

    # Act
    result = use_case.execute(produtor_id, produtor_data)

    # Assert
    assert result.id == produtor_id
    assert result.documento == produtor_data.documento
    assert result.nome == produtor_data.nome
    assert isinstance(result.data_atualizacao, datetime)
    db_session.commit.assert_called_once()
    db_session.refresh.assert_called_once_with(mock_produtor)


def test_atualizar_produtor_nao_encontrado(use_case, db_session):
    """Testa a atualização de um produtor que não existe."""
    # Arrange
    produtor_id = 999
    db_session.query.return_value.filter.return_value.first.return_value = None

    produtor_data = ProdutorCreate(documento="98765432100", nome="João Silva")

    # Act & Assert
    with pytest.raises(ValueError, match="Produtor não encontrado"):
        use_case.execute(produtor_id, produtor_data)


def test_atualizar_produtor_documento_invalido(use_case, db_session):
    """Testa a atualização de um produtor com documento inválido."""
    # Arrange
    produtor_id = 1
    mock_produtor = Farmer(id=produtor_id, documento="12345678900", nome="João Silva")
    db_session.query.return_value.filter.return_value.first.return_value = mock_produtor

    # Usando um CPF inválido que passa na validação do schema mas falha na validação de negócio
    produtor_data = ProdutorCreate(
        documento="11111111111",  # CPF inválido (todos os dígitos iguais)
        nome="João Silva",
    )

    # Act & Assert
    with pytest.raises(ValueError, match="CPF inválido"):
        use_case.execute(produtor_id, produtor_data)
