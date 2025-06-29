import re

class ValorCpfCnpj:
    """
    Objeto de valor para CPF ou CNPJ, com validação de formato e dígitos.
    Imutável.
    """
    def __init__(self, valor: str):
        valor = re.sub(r'\D', '', valor)
        if len(valor) == 11:
            if not self._valida_cpf(valor):
                raise ValueError("CPF inválido")
        elif len(valor) == 14:
            if not self._valida_cnpj(valor):
                raise ValueError("CNPJ inválido")
        else:
            raise ValueError("Valor deve ser um CPF ou CNPJ válido")
        self._valor = valor

    @property
    def valor(self) -> str:
        return self._valor

    def __eq__(self, other):
        if not isinstance(other, ValorCpfCnpj):
            return False
        return self._valor == other._valor

    def __str__(self):
        return self._valor

    @staticmethod
    def _valida_cpf(cpf: str) -> bool:
        if len(set(cpf)) == 1:
            return False
        soma = sum(int(cpf[i]) * (10 - i) for i in range(9))
        dig1 = ((soma * 10) % 11) % 10
        soma = sum(int(cpf[i]) * (11 - i) for i in range(10))
        dig2 = ((soma * 10) % 11) % 10
        return cpf[-2:] == f"{dig1}{dig2}"

    @staticmethod
    def _valida_cnpj(cnpj: str) -> bool:
        if len(set(cnpj)) == 1:
            return False
        pesos1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
        soma = sum(int(cnpj[i]) * pesos1[i] for i in range(12))
        dig1 = 11 - soma % 11
        dig1 = dig1 if dig1 < 10 else 0
        pesos2 = [6] + pesos1
        soma = sum(int(cnpj[i]) * pesos2[i] for i in range(13))
        dig2 = 11 - soma % 11
        dig2 = dig2 if dig2 < 10 else 0
        return cnpj[-2:] == f"{dig1}{dig2}"
