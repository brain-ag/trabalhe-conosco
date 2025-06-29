from .valor_cpf_cnpj import ValorCpfCnpj
from .exceptions import DocumentoInvalidoException

class ValidadorDocumentoService:
    """
    Serviço de domínio para validação de CPF/CNPJ.
    """
    @staticmethod
    def validar(documento: str) -> bool:
        try:
            ValorCpfCnpj(documento)
            return True
        except ValueError:
            raise DocumentoInvalidoException("Documento inválido (CPF ou CNPJ)")

class ValidadorAreaService:
    """
    Serviço de domínio para validação de áreas.
    """
    @staticmethod
    def validar(area_total: float, area_agricultavel: float, area_vegetacao: float) -> bool:
        if area_agricultavel < 0 or area_vegetacao < 0 or area_total < 0:
            return False
        if area_agricultavel + area_vegetacao > area_total:
            return False
        return True
