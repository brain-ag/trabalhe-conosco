class ValorArea:
    """
    Objeto de valor para área em hectares, com validação de valor positivo.
    Imutável.
    """
    def __init__(self, area: float):
        if area < 0:
            raise ValueError("Área deve ser positiva")
        self._area = area

    @property
    def area(self) -> float:
        return self._area

    def __eq__(self, other):
        if not isinstance(other, ValorArea):
            return False
        return self._area == other._area

    def __str__(self):
        return f"{self._area:.2f} ha"
