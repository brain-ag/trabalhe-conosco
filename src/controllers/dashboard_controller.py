from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from src.models.schemas import DashboardResumo
from src.models.user import User
from src.use_cases.dashboard import ObterResumoUseCase
from src.repositories.database import get_db
from src.utils.security import get_current_active_user
from src.utils.logger import dashboard_logger
from src.utils.cache import cache

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get("/resumo", response_model=DashboardResumo)
@cache(expire_time=300)  # Cache por 5 minutos
async def obter_resumo(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """Obtém um resumo das estatísticas do sistema."""
    try:
        use_case = ObterResumoUseCase(db)
        resumo = use_case.execute()
        dashboard_logger.info(
            f"Dashboard gerado: {resumo.total_propriedades} propriedades, "
            f"{resumo.area_total_hectares} hectares totais"
        )
        return resumo
    except Exception as e:
        dashboard_logger.error(f"Erro ao gerar dashboard: {str(e)}")
        raise
