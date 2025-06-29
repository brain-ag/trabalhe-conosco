from typing import List, Optional
from .fazenda import Fazenda
from .exceptions import AreaInvalidaException

class ProdutorAgregado:
    """
    Agregado raiz do domínio Produtor, garantindo regras de consistência.
    """
    def __init__(self, id: int, nome: str, cpf_cnpj: str, fazendas: Optional[List[Fazenda]] = None):
        self.id = id
        self.nome = nome
        self.cpf_cnpj = cpf_cnpj
        self.fazendas = fazendas or []
        self._validar_areas()

    def adicionar_fazenda(self, fazenda: Fazenda) -> None:
        self.fazendas.append(fazenda)
        self._validar_areas()

    def remover_fazenda(self, fazenda_id: int) -> None:
        self.fazendas = [f for f in self.fazendas if f.id != fazenda_id]
        self._validar_areas()

    def _validar_areas(self) -> None:
        for fazenda in self.fazendas:
            soma = fazenda.area_agricultavel + fazenda.area_vegetacao
            if soma > fazenda.area_total:
                raise AreaInvalidaException(
                    f"A soma das áreas agricultável e de vegetação ({soma}) excede a área total ({fazenda.area_total}) da fazenda '{fazenda.nome}'."
                )
