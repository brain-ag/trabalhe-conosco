from typing import List, Optional
from .fazenda import Fazenda

class Produtor:
    """
    Entidade do domínio que representa um produtor rural.

    Attributes:
        id (int): Identificador único do produtor.
        nome (str): Nome completo do produtor.
        cpf_cnpj (str): CPF ou CNPJ do produtor.
        fazendas (List[Fazenda]): Lista de fazendas associadas ao produtor.
    """
    def __init__(self, id: int, nome: str, cpf_cnpj: str, fazendas: Optional[List[Fazenda]] = None):
        self.id = id
        self.nome = nome
        self.cpf_cnpj = cpf_cnpj
        self.fazendas = fazendas or []

    def adicionar_fazenda(self, fazenda: Fazenda) -> None:
        """Adiciona uma fazenda à lista de fazendas do produtor."""
        self.fazendas.append(fazenda)

    def remover_fazenda(self, fazenda_id: int) -> None:
        """Remove uma fazenda da lista de fazendas do produtor pelo ID."""
        self.fazendas = [f for f in self.fazendas if f.id != fazenda_id]
