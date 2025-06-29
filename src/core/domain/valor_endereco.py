class ValorEndereco:
    """
    Objeto de valor para endereço, imutável.
    """
    def __init__(self, cidade: str, estado: str):
        if not cidade or not estado:
            raise ValueError("Cidade e estado são obrigatórios")
        self._cidade = cidade.strip()
        self._estado = estado.strip().upper()

    @property
    def cidade(self) -> str:
        return self._cidade

    @property
    def estado(self) -> str:
        return self._estado

    def __eq__(self, other):
        if not isinstance(other, ValorEndereco):
            return False
        return self._cidade == other._cidade and self._estado == other._estado

    def __str__(self):
        return f"{self._cidade}/{self._estado}"
