from typing import Optional, List
from src.core.application.repositories import IProdutorRepository
from src.core.application.dtos import ProdutorCreateDTO, ProdutorResponseDTO
from src.core.domain.produtor_agregado import ProdutorAgregado
from src.core.domain.services import ValidadorDocumentoService
from src.core.domain.exceptions import EntidadeNaoEncontradaException

class CadastrarProdutorUseCase:
    def __init__(self, produtor_repository: IProdutorRepository):
        self.produtor_repository = produtor_repository

    def execute(self, dto: ProdutorCreateDTO) -> ProdutorResponseDTO:
        ValidadorDocumentoService.validar(dto.documento)
        produtor = ProdutorAgregado(
            id=0,
            nome=dto.nome,
            cpf_cnpj=dto.documento,
            fazendas=[]
        )
        produtor_salvo = self.produtor_repository.adicionar(produtor)
        return ProdutorResponseDTO(
            id=produtor_salvo.id,
            nome=produtor_salvo.nome,
            documento=produtor_salvo.cpf_cnpj,
            fazendas=[]
        )

class EditarProdutorUseCase:
    def __init__(self, produtor_repository: IProdutorRepository):
        self.produtor_repository = produtor_repository

    def execute(self, produtor_id: int, dto: ProdutorCreateDTO) -> ProdutorResponseDTO:
        produtor = self.produtor_repository.buscar_por_id(produtor_id)
        if not produtor:
            raise EntidadeNaoEncontradaException("Produtor não encontrado")
        ValidadorDocumentoService.validar(dto.documento)
        produtor.nome = dto.nome
        produtor.cpf_cnpj = dto.documento
        produtor_editado = self.produtor_repository.editar(produtor)
        return ProdutorResponseDTO(
            id=produtor_editado.id,
            nome=produtor_editado.nome,
            documento=produtor_editado.cpf_cnpj,
            fazendas=[]
        )

class ExcluirProdutorUseCase:
    def __init__(self, produtor_repository: IProdutorRepository):
        self.produtor_repository = produtor_repository

    def execute(self, produtor_id: int) -> None:
        produtor = self.produtor_repository.buscar_por_id(produtor_id)
        if not produtor:
            raise EntidadeNaoEncontradaException("Produtor não encontrado")
        self.produtor_repository.excluir(produtor_id)

class ListarProdutoresUseCase:
    def __init__(self, produtor_repository: IProdutorRepository):
        self.produtor_repository = produtor_repository

    def execute(self) -> List[ProdutorResponseDTO]:
        produtores = self.produtor_repository.listar()
        return [
            ProdutorResponseDTO(
                id=p.id,
                nome=p.nome,
                documento=p.cpf_cnpj,
                fazendas=[]
            ) for p in produtores
        ]

class BuscarProdutorPorIdUseCase:
    def __init__(self, produtor_repository: IProdutorRepository):
        self.produtor_repository = produtor_repository

    def execute(self, produtor_id: int) -> ProdutorResponseDTO:
        produtor = self.produtor_repository.buscar_por_id(produtor_id)
        if not produtor:
            raise EntidadeNaoEncontradaException("Produtor não encontrado")
        return ProdutorResponseDTO(
            id=produtor.id,
            nome=produtor.nome,
            documento=produtor.cpf_cnpj,
            fazendas=[]
        )
