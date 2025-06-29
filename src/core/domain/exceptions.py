class DominioException(Exception):
    """Exceção base para erros de domínio."""
    pass

class AreaInvalidaException(DominioException):
    """Exceção para área inválida (ex: soma das áreas maior que total)."""
    pass

class DocumentoInvalidoException(DominioException):
    """Exceção para CPF ou CNPJ inválido."""
    pass

class EntidadeNaoEncontradaException(DominioException):
    """Exceção para entidade não encontrada no domínio."""
    pass
