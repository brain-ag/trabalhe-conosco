from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from src.controllers import produtor_controller, dashboard_controller, auth_controller
from src.repositories.database import init_db

app = FastAPI(
    title="Sistema de Gestão de Produtores Rurais",
    description="API para gerenciamento de produtores rurais, propriedades e culturas",
    version="1.0.0",
)

# Configuração do CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Inicializa o banco de dados
init_db()

# Inclui os routers
app.include_router(auth_controller.router)
app.include_router(produtor_controller.router)
app.include_router(dashboard_controller.router)


@app.get("/")
async def root():
    return {
        "message": "Bem-vindo à API de Gestão de Produtores Rurais",
        "docs": "/docs",
    }
