from typing import Optional, List
from src.core.application.repositories import IProdutorRepository
from src.core.application.dtos import FazendaDTO
from src.core.domain.fazenda import Fazenda
from src.core.domain.exceptions import EntidadeNaoEncontradaException

class AdicionarFazendaUseCase:
    def __init__(self, produtor_repository: IProdutorRepository):
        self.produtor_repository = produtor_repository

    def execute(self, produtor_id: int, dto: FazendaDTO) -> FazendaDTO:
        produtor = self.produtor_repository.buscar_por_id(produtor_id)
        if not produtor:
            raise EntidadeNaoEncontradaException("Produtor não encontrado")
        fazenda = Fazenda(
            id=0,
            nome=dto.nome,
            cidade=dto.cidade,
            estado=dto.estado,
            area_total=dto.area_total,
            area_agricultavel=dto.area_agricultavel,
            area_vegetacao=dto.area_vegetacao,
            safras=[],
            culturas=[]
        )
        produtor.adicionar_fazenda(fazenda)
        self.produtor_repository.editar(produtor)
        return dto

class EditarFazendaUseCase:
    def __init__(self, produtor_repository: IProdutorRepository):
        self.produtor_repository = produtor_repository

    def execute(self, produtor_id: int, fazenda_id: int, dto: FazendaDTO) -> FazendaDTO:
        produtor = self.produtor_repository.buscar_por_id(produtor_id)
        if not produtor:
            raise EntidadeNaoEncontradaException("Produtor não encontrado")
        fazenda = next((f for f in produtor.fazendas if f.id == fazenda_id), None)
        if not fazenda:
            raise EntidadeNaoEncontradaException("Fazenda não encontrada")
        fazenda.nome = dto.nome
        fazenda.cidade = dto.cidade
        fazenda.estado = dto.estado
        fazenda.area_total = dto.area_total
        fazenda.area_agricultavel = dto.area_agricultavel
        fazenda.area_vegetacao = dto.area_vegetacao
        self.produtor_repository.editar(produtor)
        return dto
