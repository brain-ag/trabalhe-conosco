from datetime import timedelta
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from src.models.schemas import Token, UserCreate
from src.models.user import User
from src.utils.security import (
    ACCESS_TOKEN_EXPIRE_MINUTES,
    create_access_token,
    get_password_hash,
    verify_password,
)
from src.repositories.database import get_db
from src.utils.logger import auth_logger
from src.utils.cache import cache, invalidate_cache

router = APIRouter(prefix="/auth", tags=["autenticação"])


@router.post("/register", response_model=Token)
async def register(user: UserCreate, db: Session = Depends(get_db)):
    """Registra um novo usuário."""
    try:
        # Verifica se o email já está em uso
        db_user = db.query(User).filter(User.email == user.email).first()
        if db_user:
            auth_logger.warning(
                f"Tentativa de registro com email já existente: {user.email}"
            )
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email já registrado",
            )

        # Cria o novo usuário
        hashed_password = get_password_hash(user.password)
        db_user = User(email=user.email, password=hashed_password)
        db.add(db_user)
        db.commit()
        db.refresh(db_user)

        # Gera o token
        access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
        access_token = create_access_token(
            data={"sub": user.email}, expires_delta=access_token_expires
        )
        auth_logger.info(f"Novo usuário registrado com sucesso: {user.email}")
        return {"access_token": access_token, "token_type": "bearer"}
    except Exception as e:
        auth_logger.error(f"Erro ao registrar usuário {user.email}: {str(e)}")
        raise


@router.post("/token", response_model=Token)
@cache(expire_time=300)  # Cache por 5 minutos
async def login(
    form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)
):
    """Autentica um usuário e retorna um token."""
    try:
        # Busca o usuário
        user = db.query(User).filter(User.email == form_data.username).first()
        if not user:
            auth_logger.warning(
                f"Tentativa de login com email não encontrado: {form_data.username}"
            )
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Email ou senha incorretos",
                headers={"WWW-Authenticate": "Bearer"},
            )

        if not verify_password(form_data.password, user.password):
            auth_logger.warning(
                f"Tentativa de login com senha incorreta para: {form_data.username}"
            )
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Email ou senha incorretos",
                headers={"WWW-Authenticate": "Bearer"},
            )

        # Gera o token
        access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
        access_token = create_access_token(
            data={"sub": user.email}, expires_delta=access_token_expires
        )
        auth_logger.info(f"Login bem-sucedido para: {form_data.username}")
        return {"access_token": access_token, "token_type": "bearer"}
    except Exception as e:
        auth_logger.error(f"Erro ao realizar login para {form_data.username}: {str(e)}")
        raise
