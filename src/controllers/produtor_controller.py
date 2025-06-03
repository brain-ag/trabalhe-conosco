from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from src.models.schemas import (
    ProdutorCreate,
    Produtor,
    PropriedadeCreate,
    CulturaCreate,
)
from src.models.farmer import Farmer
from src.models.user import User
from src.use_cases.produtor import ProdutorUseCase
from src.repositories.database import get_db
from src.utils.security import get_current_active_user
from src.utils.logger import produtor_logger
from src.utils.cache import cache, invalidate_cache

router = APIRouter(prefix="/produtores", tags=["produtores"])


@router.post("/", response_model=Produtor)
def criar_produtor(
    produtor: ProdutorCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """Cria um novo produtor rural."""
    try:
        use_case = ProdutorUseCase(db)
        novo_produtor = use_case.criar_produtor(produtor)
        # Invalida o cache de listagem
        invalidate_cache("listar_produtores:*")
        produtor_logger.info(f"Novo produtor criado: {novo_produtor.nome}")
        return novo_produtor
    except Exception as e:
        produtor_logger.error(f"Erro ao criar produtor: {str(e)}")
        raise


@router.get("/", response_model=List[Produtor])
@cache(expire_time=300)  # Cache por 5 minutos
async def listar_produtores(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """Lista todos os produtores."""
    try:
        use_case = ProdutorUseCase(db)
        produtores = use_case.listar_produtores()
        produtor_logger.info(f"Listados {len(produtores)} produtores")
        return produtores
    except Exception as e:
        produtor_logger.error(f"Erro ao listar produtores: {str(e)}")
        raise


@router.get("/{produtor_id}", response_model=Produtor)
@cache(expire_time=300)  # Cache por 5 minutos
async def obter_produtor(
    produtor_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """Obtém um produtor pelo ID."""
    try:
        use_case = ProdutorUseCase(db)
        produtor = use_case.obter_produtor(produtor_id)
        if not produtor:
            produtor_logger.warning(f"Produtor não encontrado: ID {produtor_id}")
            raise HTTPException(status_code=404, detail="Produtor não encontrado")
        produtor_logger.info(f"Produtor obtido: {produtor.nome}")
        return produtor
    except Exception as e:
        produtor_logger.error(f"Erro ao obter produtor {produtor_id}: {str(e)}")
        raise


@router.put("/{produtor_id}", response_model=Produtor)
def atualizar_produtor(
    produtor_id: int,
    produtor: ProdutorCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """Atualiza um produtor existente."""
    try:
        use_case = ProdutorUseCase(db)
        produtor_atualizado = use_case.atualizar_produtor(produtor_id, produtor)
        if not produtor_atualizado:
            produtor_logger.warning(
                f"Produtor não encontrado para atualização: ID {produtor_id}"
            )
            raise HTTPException(status_code=404, detail="Produtor não encontrado")
        # Invalida os caches relacionados
        invalidate_cache(f"obter_produtor:*{produtor_id}*")
        invalidate_cache("listar_produtores:*")
        produtor_logger.info(f"Produtor atualizado: {produtor_atualizado.nome}")
        return produtor_atualizado
    except Exception as e:
        produtor_logger.error(f"Erro ao atualizar produtor {produtor_id}: {str(e)}")
        raise


@router.delete("/{produtor_id}")
def deletar_produtor(
    produtor_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """Deleta um produtor."""
    try:
        use_case = ProdutorUseCase(db)
        if not use_case.deletar_produtor(produtor_id):
            produtor_logger.warning(
                f"Produtor não encontrado para deleção: ID {produtor_id}"
            )
            raise HTTPException(status_code=404, detail="Produtor não encontrado")
        # Invalida os caches relacionados
        invalidate_cache(f"obter_produtor:*{produtor_id}*")
        invalidate_cache("listar_produtores:*")
        produtor_logger.info(f"Produtor deletado: ID {produtor_id}")
        return {"message": "Produtor deletado com sucesso"}
    except Exception as e:
        produtor_logger.error(f"Erro ao deletar produtor {produtor_id}: {str(e)}")
        raise


@router.post("/{produtor_id}/propriedades", response_model=Produtor)
def adicionar_propriedade(
    produtor_id: int,
    propriedade: PropriedadeCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """Adiciona uma propriedade a um produtor."""
    try:
        use_case = ProdutorUseCase(db)
        try:
            use_case.adicionar_propriedade(produtor_id, propriedade)
            produtor = use_case.obter_produtor(produtor_id)
            # Invalida os caches relacionados
            invalidate_cache(f"obter_produtor:*{produtor_id}*")
            invalidate_cache("listar_produtores:*")
            produtor_logger.info(
                f"Propriedade adicionada ao produtor {produtor_id}: {propriedade.nome}"
            )
            return produtor
        except ValueError as e:
            produtor_logger.warning(
                f"Erro ao adicionar propriedade ao produtor {produtor_id}: {str(e)}"
            )
            raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        produtor_logger.error(
            f"Erro ao adicionar propriedade ao produtor {produtor_id}: {str(e)}"
        )
        raise


@router.post(
    "/{produtor_id}/propriedades/{propriedade_id}/culturas", response_model=Produtor
)
def adicionar_cultura(
    produtor_id: int,
    propriedade_id: int,
    cultura: CulturaCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """Adiciona uma cultura a uma propriedade."""
    try:
        use_case = ProdutorUseCase(db)
        produtor = use_case.adicionar_cultura(produtor_id, propriedade_id, cultura)
        if not produtor:
            produtor_logger.warning(
                f"Produtor ou propriedade não encontrados: Produtor {produtor_id}, Propriedade {propriedade_id}"
            )
            raise HTTPException(
                status_code=404, detail="Produtor ou propriedade não encontrados"
            )
        # Invalida os caches relacionados
        invalidate_cache(f"obter_produtor:*{produtor_id}*")
        invalidate_cache("listar_produtores:*")
        produtor_logger.info(
            f"Cultura adicionada à propriedade {propriedade_id} do produtor {produtor_id}: {cultura.nome}"
        )
        return produtor
    except Exception as e:
        produtor_logger.error(
            f"Erro ao adicionar cultura à propriedade {propriedade_id} do produtor {produtor_id}: {str(e)}"
        )
        raise
