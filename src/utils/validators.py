"""Funções de validação para o sistema."""


def validar_cpf(cpf: str) -> bool:
    """Valida um CPF.

    Args:
        cpf: String contendo o CPF a ser validado (apenas números).

    Returns:
        bool: True se o CPF for válido, False caso contrário.
    """
    # Remove caracteres não numéricos
    cpf = "".join(filter(str.isdigit, cpf))

    # Verifica se tem 11 dígitos
    if len(cpf) != 11:
        return False

    # Verifica se todos os dígitos são iguais
    if cpf == cpf[0] * 11:
        return False

    # Validação do primeiro dígito verificador
    soma = sum(int(cpf[i]) * (10 - i) for i in range(9))
    digito1 = (soma * 10 % 11) % 10
    if int(cpf[9]) != digito1:
        return False

    # Validação do segundo dígito verificador
    soma = sum(int(cpf[i]) * (11 - i) for i in range(10))
    digito2 = (soma * 10 % 11) % 10
    if int(cpf[10]) != digito2:
        return False

    return True


def validar_cnpj(cnpj: str) -> bool:
    """Valida um CNPJ.

    Args:
        cnpj: String contendo o CNPJ a ser validado (apenas números).

    Returns:
        bool: True se o CNPJ for válido, False caso contrário.
    """
    # Remove caracteres não numéricos
    cnpj = "".join(filter(str.isdigit, cnpj))

    # Verifica se tem 14 dígitos
    if len(cnpj) != 14:
        return False

    # Verifica se todos os dígitos são iguais
    if cnpj == cnpj[0] * 14:
        return False

    # Validação do primeiro dígito verificador
    soma = 0
    peso = 5
    for i in range(12):
        soma += int(cnpj[i]) * peso
        peso = peso - 1 if peso > 2 else 9
    digito1 = 11 - (soma % 11)
    if digito1 > 9:
        digito1 = 0
    if int(cnpj[12]) != digito1:
        return False

    # Validação do segundo dígito verificador
    soma = 0
    peso = 6
    for i in range(13):
        soma += int(cnpj[i]) * peso
        peso = peso - 1 if peso > 2 else 9
    digito2 = 11 - (soma % 11)
    if digito2 > 9:
        digito2 = 0
    if int(cnpj[13]) != digito2:
        return False

    return True
