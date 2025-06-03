# SQLAlchemy ORM

## Visão Geral

O projeto utiliza SQLAlchemy ORM para mapeamento objeto-relacional, seguindo as melhores práticas de Clean Architecture. A implementação está dividida em camadas para manter a independência do domínio.

## Estrutura

```
src/
├── domain/
│   ├── entities/        # Modelos de domínio
│   └── repositories/    # Interfaces dos repositórios
└── infrastructure/
    ├── database/        # Configurações do SQLAlchemy
    └── repositories/    # Implementações dos repositórios
```

## Configuração

### Engine e Sessão

```python
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

# Configuração do engine
engine = create_engine(
    DATABASE_URL,
    echo=True,  # Log de queries (desenvolvimento)
    pool_pre_ping=True  # Verifica conexão antes de usar
)

# Configuração da sessão
SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine
)

# Base para modelos
Base = declarative_base()
```

### Context Manager para Sessão

```python
from contextlib import contextmanager

@contextmanager
def get_db():
    """Context manager para gerenciar sessões do banco de dados."""
    db = SessionLocal()
    try:
        yield db
        db.commit()
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()
```

## Modelos

### Modelo de Usuário

```python
from sqlalchemy import Column, Integer, String, DateTime, Boolean
from datetime import datetime

class User(Base):
    """Modelo de domínio para Usuário."""
    
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True)
    hashed_password = Column(String)
    is_active = Column(Boolean, default=True)
    is_admin = Column(Boolean, default=False)
    data_criacao = Column(DateTime, default=datetime.utcnow)
    data_atualizacao = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
```

### Exemplo de Modelo de Domínio

```python
from sqlalchemy import Column, Integer, String, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from datetime import datetime

class Farmer(Base):
    """Modelo de domínio para Produtor."""
    
    __tablename__ = "farmers"
    
    id = Column(Integer, primary_key=True, index=True)
    documento = Column(String, unique=True, index=True)
    name = Column(String)
    data_criacao = Column(DateTime, default=datetime.utcnow)
    data_atualizacao = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relacionamentos
    propriedades = relationship("Property", back_populates="produtor")
```

## Repositórios

### Interface do Repositório de Usuário

```python
from abc import ABC, abstractmethod
from typing import Optional
from domain.entities.user import User

class UserRepository(ABC):
    """Interface do repositório de usuários."""
    
    @abstractmethod
    def create(self, user: User) -> User:
        """Cria um novo usuário."""
        pass
    
    @abstractmethod
    def get_by_email(self, email: str) -> Optional[User]:
        """Obtém um usuário pelo email."""
        pass
    
    @abstractmethod
    def get_by_id(self, user_id: int) -> Optional[User]:
        """Obtém um usuário pelo ID."""
        pass
```

### Implementação do Repositório de Usuário

```python
from sqlalchemy.orm import Session
from domain.entities.user import User
from domain.repositories.user_repository import UserRepository

class SQLAlchemyUserRepository(UserRepository):
    """Implementação do repositório de usuários usando SQLAlchemy."""
    
    def __init__(self, session: Session):
        self.session = session
    
    def create(self, user: User) -> User:
        self.session.add(user)
        self.session.commit()
        self.session.refresh(user)
        return user
    
    def get_by_email(self, email: str) -> Optional[User]:
        return self.session.query(User).filter(User.email == email).first()
    
    def get_by_id(self, user_id: int) -> Optional[User]:
        return self.session.query(User).filter(User.id == user_id).first()
```

### Interface do Repositório

```python
from abc import ABC, abstractmethod
from typing import List, Optional
from domain.entities.farmer import Farmer

class FarmerRepository(ABC):
    """Interface do repositório de produtores."""
    
    @abstractmethod
    def create(self, farmer: Farmer) -> Farmer:
        """Cria um novo produtor."""
        pass
    
    @abstractmethod
    def get_by_id(self, farmer_id: int) -> Optional[Farmer]:
        """Obtém um produtor pelo ID."""
        pass
    
    @abstractmethod
    def list_all(self) -> List[Farmer]:
        """Lista todos os produtores."""
        pass
```

### Implementação do Repositório

```python
from sqlalchemy.orm import Session
from domain.entities.farmer import Farmer
from domain.repositories.farmer_repository import FarmerRepository

class SQLAlchemyFarmerRepository(FarmerRepository):
    """Implementação do repositório de produtores usando SQLAlchemy."""
    
    def __init__(self, session: Session):
        self.session = session
    
    def create(self, farmer: Farmer) -> Farmer:
        self.session.add(farmer)
        self.session.commit()
        self.session.refresh(farmer)
        return farmer
    
    def get_by_id(self, farmer_id: int) -> Optional[Farmer]:
        return self.session.query(Farmer).filter(Farmer.id == farmer_id).first()
    
    def list_all(self) -> List[Farmer]:
        return self.session.query(Farmer).all()
```

## Relacionamentos

### One-to-Many (Produtor -> Propriedades)

```python
class Property(Base):
    """Modelo de domínio para Propriedade."""
    
    __tablename__ = "properties"
    
    id = Column(Integer, primary_key=True, index=True)
    nome = Column(String)
    area_total = Column(Float)
    area_agricultavel = Column(Float)
    area_vegetacao = Column(Float)
    estado = Column(String)
    municipio = Column(String)
    produtor_id = Column(Integer, ForeignKey("farmers.id"))
    
    # Relacionamento com Produtor
    produtor = relationship("Farmer", back_populates="propriedades")
```

### Many-to-One (Culturas -> Propriedade)

```python
class Crop(Base):
    """Modelo de domínio para Cultura."""
    
    __tablename__ = "crops"
    
    id = Column(Integer, primary_key=True, index=True)
    nome = Column(String)
    area = Column(Float)
    propriedade_id = Column(Integer, ForeignKey("properties.id"))
    
    # Relacionamento com Propriedade
    propriedade = relationship("Property", back_populates="culturas")
```

## Queries

### Exemplos de Queries Comuns

```python
# Busca com filtros
farmers = session.query(Farmer).filter(Farmer.estado == "SP").all()

# Busca com joins
properties = (
    session.query(Property)
    .join(Farmer)
    .filter(Farmer.documento == "12345678900")
    .all()
)

# Agregações
total_area = (
    session.query(func.sum(Property.area_total))
    .filter(Property.estado == "SP")
    .scalar()
)

# Ordenação
farmers = (
    session.query(Farmer)
    .order_by(Farmer.nome)
    .all()
)
```

## Transações

### Uso de Transações

```python
def create_farmer_with_property(farmer_data: dict, property_data: dict):
    """Cria um produtor com uma propriedade em uma única transação."""
    with get_db() as db:
        farmer = Farmer(**farmer_data)
        db.add(farmer)
        db.flush()  # Gera ID do farmer
        
        property = Property(**property_data, produtor_id=farmer.id)
        db.add(property)
        
        # Commit automático ao sair do context manager
```

## Migrações

### Criando Migrações

```bash
# Criar nova migração
alembic revision --autogenerate -m "descricao da migracao"

# Aplicar migrações
alembic upgrade head

# Reverter última migração
alembic downgrade -1
```

### Exemplo de Migração

```python
"""add user table

Revision ID: abc123
Revises: def456
Create Date: 2024-03-14 10:00:00.000000

"""
from alembic import op
import sqlalchemy as sa

def upgrade():
    op.create_table(
        'users',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('email', sa.String(), nullable=False),
        sa.Column('hashed_password', sa.String(), nullable=False),
        sa.Column('is_active', sa.Boolean(), nullable=False),
        sa.Column('is_admin', sa.Boolean(), nullable=False),
        sa.Column('data_criacao', sa.DateTime(), nullable=False),
        sa.Column('data_atualizacao', sa.DateTime(), nullable=False),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_users_email'), 'users', ['email'], unique=True)
    op.create_index(op.f('ix_users_id'), 'users', ['id'], unique=False)

def downgrade():
    op.drop_index(op.f('ix_users_id'), table_name='users')
    op.drop_index(op.f('ix_users_email'), table_name='users')
    op.drop_table('users')
```

## Cache

### Configuração do Cache

```python
from redis import Redis
from functools import wraps
import json

# Configuração do Redis
redis_client = Redis(
    host='localhost',
    port=6379,
    db=0,
    decode_responses=True
)

def cache(ttl: int = 300):
    """Decorator para cache de queries."""
    def decorator(func):
        @wraps(func)
        def wrapper(*args, **kwargs):
            # Gera chave única para a query
            key = f"{func.__name__}:{str(args)}:{str(kwargs)}"
            
            # Tenta obter do cache
            cached_result = redis_client.get(key)
            if cached_result:
                return json.loads(cached_result)
            
            # Executa a query
            result = func(*args, **kwargs)
            
            # Salva no cache
            redis_client.setex(
                key,
                ttl,
                json.dumps(result)
            )
            
            return result
        return wrapper
    return decorator
```

### Exemplo de Uso do Cache

```python
class SQLAlchemyFarmerRepository(FarmerRepository):
    def __init__(self, session: Session):
        self.session = session
    
    @cache(ttl=300)  # Cache por 5 minutos
    def list_all(self) -> List[Farmer]:
        return self.session.query(Farmer).all()
    
    @cache(ttl=300)  # Cache por 5 minutos
    def get_by_id(self, farmer_id: int) -> Optional[Farmer]:
        return self.session.query(Farmer).filter(Farmer.id == farmer_id).first()
```

## Boas Práticas

1. **Transações**
   - Use o context manager `get_db()`
   - Faça commit apenas quando necessário
   - Trate exceções adequadamente

2. **Queries**
   - Use eager loading quando apropriado
   - Evite N+1 queries
   - Use índices para campos frequentemente consultados

3. **Cache**
   - Cache apenas dados que não mudam frequentemente
   - Defina TTL apropriado
   - Invalide cache em operações de escrita

4. **Segurança**
   - Nunca armazene senhas em texto puro
   - Use prepared statements
   - Valide dados de entrada

5. **Performance**
   - Use paginação para listagens grandes
   - Otimize queries complexas
   - Monitore o tempo de execução das queries 