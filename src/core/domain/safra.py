from typing import List

class Safra:
    """
    Entidade do domínio que representa uma safra agrícola.

    Attributes:
        id (int): Identificador único da safra.
        ano (int): Ano da safra.
        culturas (List[str]): Lista de culturas plantadas nesta safra.
    """
    def __init__(self, id: int, ano: int, culturas: List[str]):
        self.id = id
        self.ano = ano
        self.culturas = culturas or []

    def adicionar_cultura(self, cultura: str) -> None:
        """Adiciona uma cultura à safra."""
        if cultura not in self.culturas:
            self.culturas.append(cultura)
