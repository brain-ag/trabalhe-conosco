# Instruções de Execução

Este documento descreve as diferentes formas de executar a aplicação.

## Pré-requisitos

### Execução Local
- Python 3.11 ou superior
- PostgreSQL 14 ou superior
- Redis 6 ou superior
- Git

### Execução via Docker
- Docker 20.10 ou superior
- Docker Compose 2.0 ou superior
- Git

## Opção 1: Execução Local

### 1. Configurar Ambiente Virtual

```bash
# Criar ambiente virtual
python -m venv .venv

# Ativar ambiente virtual
# Windows
.venv\Scripts\activate
# Linux/Mac
source .venv/bin/activate
```

### 2. Instalar Dependências

```bash
pip install -r requirements.txt
```

### 3. Configurar Banco de Dados

```bash
# Criar banco de dados
alembic upgrade head
```

### 4. Configurar Variáveis de Ambiente

Criar arquivo `.env` na raiz do projeto:
```env
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/trabalhe_conosco
REDIS_URL=redis://localhost:6379/0
JWT_SECRET=seu_secret_aqui
```

### 5. Iniciar Aplicação

```bash
uvicorn src.main:app --reload
```

A aplicação estará disponível em `http://localhost:8000`

## Opção 2: Execução via Docker

### 1. Configurar Variáveis de Ambiente

Criar arquivo `infra/docker/.env`:
```env
POSTGRES_USER=postgres
POSTGRES_PASSWORD=postgres
POSTGRES_DB=trabalhe_conosco
REDIS_URL=redis://redis:6379/0
JWT_SECRET=seu_secret_aqui
```

### 2. Construir e Iniciar Containers

```bash
# Na raiz do projeto
docker-compose -f infra/docker/docker-compose.yml up --build
```

### 3. Acessar a Aplicação

- API: `http://localhost:8000`
- Documentação Swagger: `http://localhost:8000/docs`
- Documentação ReDoc: `http://localhost:8000/redoc`
- Health Check: `http://localhost:8000/health`

### 4. Verificar Status da Aplicação

```bash
# Verificar status via curl
curl http://localhost:8000/health

# Verificar logs
docker-compose -f infra/docker/docker-compose.yml logs -f api

# Verificar status dos containers
docker-compose -f infra/docker/docker-compose.yml ps
```

### 5. Serviços Disponíveis

- **API (FastAPI)**
  - Porta: 8000
  - Host: localhost

- **Banco de Dados (PostgreSQL)**
  - Porta: 5432
  - Host: localhost
  - Usuário: postgres
  - Senha: postgres
  - Banco: trabalhe_conosco

- **Redis (Cache)**
  - Porta: 6379
  - Host: localhost

## Testando a Aplicação

### 1. Registrar Usuário

```bash
curl -X POST "http://localhost:8000/auth/register" \
     -H "Content-Type: application/json" \
     -d '{"email": "teste@exemplo.com", "password": "senha123"}'
```

### 2. Fazer Login

```bash
curl -X POST "http://localhost:8000/auth/token" \
     -H "Content-Type: application/x-www-form-urlencoded" \
     -d "username=teste@exemplo.com&password=senha123"
```

### 3. Usar Token para Acessar Endpoints

```bash
curl -X GET "http://localhost:8000/produtores" \
     -H "Authorization: Bearer SEU_TOKEN_AQUI"
```

## Alternativa: Usando Swagger UI

1. Acesse `http://localhost:8000/docs`
2. Registre um usuário usando o endpoint `/auth/register`
3. Faça login usando o endpoint `/auth/token`
4. Clique no botão "Authorize" e insira o token
5. Teste os endpoints protegidos

## Troubleshooting

### Problemas comuns na execução local:

1. **Erro de conexão com Redis**
   - A aplicação continuará funcionando sem cache
   - Para usar cache, instale e inicie o Redis localmente
   - Verifique se o Redis está rodando: `redis-cli ping`

2. **Erro de conexão com PostgreSQL**
   - Verifique se o PostgreSQL está instalado e rodando
   - Verifique as credenciais no arquivo `.env`
   - Teste a conexão: `psql -U postgres -d trabalhe_conosco`

3. **Erro de permissão**
   - Verifique as permissões do diretório de logs
   - Verifique as permissões do banco de dados
   - Verifique as permissões do Redis

### Problemas comuns no Docker:

1. **Portas em uso**
   - Verifique se as portas 8000, 5432 e 6379 estão disponíveis
   - Pare outros serviços que possam estar usando essas portas
   - Use `docker ps` para verificar containers em execução

2. **Erro de permissão**
   - No Linux/Mac, pode ser necessário usar `sudo` para comandos Docker
   - Verifique as permissões dos volumes Docker
   - Verifique as permissões do diretório de logs

3. **Erro de rede**
   - Verifique se a rede Docker está funcionando
   - Use `docker network ls` para listar redes
   - Use `docker network inspect` para verificar detalhes

4. **Erro de volume**
   - Verifique se os volumes estão criados
   - Use `docker volume ls` para listar volumes
   - Use `docker volume inspect` para verificar detalhes 