import json
from functools import wraps
from typing import Any, Callable, Optional
import redis
import os
from src.utils.logger import produtor_logger

# Configuração do Redis
REDIS_HOST = os.getenv("REDIS_HOST", "localhost")
REDIS_PORT = int(os.getenv("REDIS_PORT", 6379))

redis_client = redis.Redis(
    host=REDIS_HOST, port=REDIS_PORT, db=0, decode_responses=True
)


def cache(expire_time: int = 300):  # 5 minutos por padrão
    """
    Decorator para cache de funções.

    Args:
        expire_time (int): Tempo de expiração do cache em segundos
    """

    def decorator(func: Callable) -> Callable:
        @wraps(func)
        async def wrapper(*args, **kwargs) -> Any:
            try:
                # Gera uma chave única para o cache baseada na função e argumentos
                cache_key = f"{func.__name__}:{str(args)}:{str(kwargs)}"

                # Tenta obter do cache
                cached_value = redis_client.get(cache_key)
                if cached_value:
                    produtor_logger.info(f"Cache hit para {cache_key}")
                    return json.loads(cached_value)

                # Se não estiver em cache, executa a função
                produtor_logger.info(f"Cache miss para {cache_key}")
                result = await func(*args, **kwargs)

                # Armazena o resultado no cache
                redis_client.setex(cache_key, expire_time, json.dumps(result))

                return result
            except redis.ConnectionError:
                # Se não conseguir conectar ao Redis, executa a função normalmente
                produtor_logger.warning("Redis não disponível, executando sem cache")
                return await func(*args, **kwargs)

        return wrapper

    return decorator


def invalidate_cache(pattern: str) -> None:
    """
    Invalida todas as chaves de cache que correspondem ao padrão.

    Args:
        pattern (str): Padrão para buscar chaves (ex: "listar_produtores:*")
    """
    try:
        keys = redis_client.keys(pattern)
        if keys:
            redis_client.delete(*keys)
            produtor_logger.info(f"Cache invalidado para padrão: {pattern}")
    except redis.ConnectionError:
        produtor_logger.warning(
            "Redis não disponível, não foi possível invalidar cache"
        )
