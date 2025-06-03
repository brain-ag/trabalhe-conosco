# Documentação da API

## Visão Geral

A API do Sistema de Gestão de Produtores Rurais fornece endpoints para gerenciar produtores, propriedades e culturas. Todos os endpoints retornam respostas em formato JSON.

## Ambientes de Execução

A API pode ser executada de duas formas:

### 1. Execução Local
- URL Base: `http://localhost:8000`
- Requer PostgreSQL e Redis instalados localmente
- Configurações em `.env`
- Ideal para desenvolvimento

### 2. Execução via Docker
- URL Base: `http://localhost:8000`
- Todos os serviços (API, PostgreSQL, Redis) em containers
- Configurações em `infra/docker/.env`
- Ideal para testes e produção

## Autenticação

A API utiliza autenticação via JWT (JSON Web Tokens). Para acessar os endpoints protegidos, é necessário:

1. Registrar um usuário
2. Fazer login para obter o token
3. Incluir o token no header `Authorization` de todas as requisições

### Registrar Usuário
```http
POST /auth/register
```
**Body:**
```json
{
  "email": "usuario@exemplo.com",
  "password": "senha123"
}
```

### Login
```http
POST /auth/token
```
**Body (form-data):**
```
username: usuario@exemplo.com
password: senha123
```
**Response:**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "token_type": "bearer"
}
```

### Usar Token
```http
GET /produtores/
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

## Health Check

### Verificar Status da Aplicação
```http
GET /health
```
**Response:**
```json
{
  "status": "healthy",
  "version": "1.0.0",
  "timestamp": "2024-03-14T10:00:00"
}
```

## Cache

A API utiliza Redis para cache de dados frequentemente acessados. Os seguintes endpoints são cacheados:

- GET `/produtores/` (TTL: 5 minutos)
- GET `/produtores/{produtor_id}` (TTL: 5 minutos)
- GET `/dashboard/resumo` (TTL: 10 minutos)
- GET `/auth/me` (TTL: 5 minutos)

O cache é invalidado automaticamente quando:
- Um novo produtor é criado
- Um produtor é atualizado
- Um produtor é deletado
- Uma propriedade é adicionada
- Uma cultura é adicionada
- Uma usuário atualiza seus dados

## Sequência de Teste Recomendada

1. Registrar um usuário
2. Fazer login para obter o token
3. Criar um produtor (usando o token)
4. Adicionar uma propriedade ao produtor
5. Adicionar uma cultura à propriedade
6. Verificar o dashboard
7. Atualizar o produtor
8. Listar todos os produtores
9. Obter um produtor específico
10. Deletar o produtor

## Endpoints

### 1. Produtores

#### Criar Produtor
```http
POST /produtores/
```
**Body:**
```json
{
  "documento": "12345678901",  // CPF (11 dígitos) ou CNPJ (14 dígitos)
  "nome": "João da Silva"
}
```

#### Listar Produtores
```http
GET /produtores/
```
**Response:**
```json
[
  {
    "id": 1,
    "documento": "12345678901",
    "nome": "João da Silva",
    "propriedades": [
      {
        "id": 1,
        "nome": "Fazenda São João",
        "cidade": "São Paulo",
        "estado": "SP",
        "area_total": 1000.0,
        "area_agricultavel": 700.0,
        "area_vegetacao": 300.0,
        "produtor_id": 1,
        "culturas": [
          {
            "id": 1,
            "nome": "Soja",
            "ano_safra": 2024,
            "area": 500.0,
            "propriedade_id": 1,
            "data_criacao": "2024-03-14T10:00:00",
            "data_atualizacao": "2024-03-14T10:00:00"
          }
        ],
        "data_criacao": "2024-03-14T10:00:00",
        "data_atualizacao": "2024-03-14T10:00:00"
      }
    ],
    "data_criacao": "2024-03-14T10:00:00",
    "data_atualizacao": "2024-03-14T10:00:00"
  }
]
```

#### Obter Produtor
```http
GET /produtores/{produtor_id}
```
**Response:** Mesmo formato do item da lista acima

#### Atualizar Produtor
```http
PUT /produtores/{produtor_id}
```
**Body:**
```json
{
  "documento": "12345678901",
  "nome": "João da Silva Atualizado"
}
```

#### Deletar Produtor
```http
DELETE /produtores/{produtor_id}
```
**Response:**
```json
{
  "message": "Produtor deletado com sucesso"
}
```

### 2. Propriedades

#### Adicionar Propriedade
```http
POST /produtores/{produtor_id}/propriedades
```
**Body:**
```json
{
  "nome": "Fazenda São João",
  "cidade": "São Paulo",
  "estado": "SP",
  "area_total": 1000.0,
  "area_agricultavel": 700.0,
  "area_vegetacao": 300.0
}
```

### 3. Culturas

#### Adicionar Cultura
```http
POST /produtores/{produtor_id}/propriedades/{propriedade_id}/culturas
```