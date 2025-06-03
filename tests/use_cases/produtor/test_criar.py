"""Testes unitários para o caso de uso de criação de produtores."""

import pytest
from datetime import datetime
from unittest.mock import MagicMock

from src.models.farmer import Farmer
from src.models.schemas import ProdutorCreate
from src.use_cases.produtor.criar import CriarProdutorUseCase


@pytest.fixture
def db_session():
    """Fixture para sessão do banco de dados."""
    return MagicMock()


@pytest.fixture
def use_case(db_session):
    """Fixture para o caso de uso."""
    return CriarProdutorUseCase(db_session)


def test_criar_produtor_sucesso(use_case, db_session):
    """Testa a criação de um produtor com sucesso."""
    # Arrange
    produtor_data = ProdutorCreate(
        documento="529.982.247-25", nome="João Silva"
    )  # CPF válido

    # Act
    result = use_case.execute(produtor_data)

    # Assert
    assert isinstance(result, Farmer)
    assert result.documento == "52998224725"  # Documento formatado
    assert result.nome == "João Silva"
    assert isinstance(result.data_criacao, datetime)
    assert isinstance(result.data_atualizacao, datetime)

    # Verifica se os métodos do banco foram chamados
    db_session.add.assert_called_once()
    db_session.commit.assert_called_once()
    db_session.refresh.assert_called_once_with(result)


def test_criar_produtor_cnpj(use_case, db_session):
    """Testa a criação de um produtor com CNPJ."""
    # Arrange
    produtor_data = ProdutorCreate(
        documento="33.000.167/0001-01", nome="Empresa Agrícola"  # CNPJ válido
    )

    # Act
    result = use_case.execute(produtor_data)

    # Assert
    assert result.documento == "33000167000101"  # CNPJ formatado
    assert result.nome == "Empresa Agrícola"
    assert isinstance(result.data_criacao, datetime)
    assert isinstance(result.data_atualizacao, datetime)

    # Verifica se os métodos do banco foram chamados
    db_session.add.assert_called_once()
    db_session.commit.assert_called_once()
    db_session.refresh.assert_called_once_with(result)


def test_criar_produtor_documento_invalido(use_case, db_session):
    """Testa a criação de um produtor com documento inválido."""
    # Arrange
    produtor_data = ProdutorCreate(
        documento="12345678901234",  # CNPJ inválido (todos os dígitos iguais)
        nome="João Silva",
    )

    # Act & Assert
    with pytest.raises(ValueError, match="CNPJ inválido"):
        use_case.execute(produtor_data)


def test_criar_produtor_cpf_invalido(use_case, db_session):
    """Testa a criação de um produtor com CPF inválido."""
    # Arrange
    produtor_data = ProdutorCreate(
        documento="11111111111",  # CPF inválido (todos os dígitos iguais)
        nome="João Silva",
    )

    # Act & Assert
    with pytest.raises(ValueError, match="CPF inválido"):
        use_case.execute(produtor_data)
