from typing import Generator
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, Session, declarative_base

engine = create_engine("sqlite:///./test.db", connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# exponha o Base para declarative models
Base = declarative_base()


def init_db():
    # importe aqui todos os módulos de model que usam Base
    from src.models.farmer import Farmer
    from src.models.property import Property
    from src.models.crop import Crop

    Base.metadata.create_all(bind=engine)


def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
