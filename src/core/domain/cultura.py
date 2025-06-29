class Cultura:
    """
    Entidade do domínio que representa uma cultura agrícola (ex: Soja, Milho, Café).

    Attributes:
        id (int): Identificador único da cultura.
        nome (str): Nome da cultura.
    """
    def __init__(self, id: int, nome: str):
        self.id = id
        self.nome = nome
