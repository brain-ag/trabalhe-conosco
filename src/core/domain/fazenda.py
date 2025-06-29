from typing import List, Optional

class Fazenda:
    """
    Entidade do domínio que representa uma fazenda/propriedade rural.

    Attributes:
        id (int): Identificador único da fazenda.
        nome (str): Nome da fazenda.
        cidade (str): Cidade onde está localizada.
        estado (str): Estado da fazenda.
        area_total (float): Área total em hectares.
        area_agricultavel (float): Área agricultável em hectares.
        area_vegetacao (float): Área de vegetação em hectares.
        safras (List[str]): Lista de safras registradas.
        culturas (List[str]): Lista de culturas plantadas.
    """
    def __init__(
        self,
        id: int,
        nome: str,
        cidade: str,
        estado: str,
        area_total: float,
        area_agricultavel: float,
        area_vegetacao: float,
        safras: Optional[List[str]] = None,
        culturas: Optional[List[str]] = None,
    ):
        self.id = id
        self.nome = nome
        self.cidade = cidade
        self.estado = estado
        self.area_total = area_total
        self.area_agricultavel = area_agricultavel
        self.area_vegetacao = area_vegetacao
        self.safras = safras or []
        self.culturas = culturas or []

    def adicionar_safra(self, safra: str) -> None:
        """Adiciona uma safra à fazenda."""
        if safra not in self.safras:
            self.safras.append(safra)

    def adicionar_cultura(self, cultura: str) -> None:
        """Adiciona uma cultura à fazenda."""
        if cultura not in self.culturas:
            self.culturas.append(cultura)
