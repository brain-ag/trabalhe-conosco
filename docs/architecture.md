# Arquitetura do Sistema de Gestão de Produtores Rurais

## Visão Geral

Este sistema foi desenvolvido seguindo os princípios da Clean Architecture, com o objetivo de criar uma aplicação robusta, testável e manutenível para gestão de produtores rurais, suas propriedades e culturas.

## Padrões de Design Utilizados

### 1. Clean Architecture
- Separação em camadas (Domain, Application, Infrastructure, Presentation)
- Independência de frameworks
- Regras de negócio isoladas no domínio
- Dependências apontando para dentro

### 2. Repository Pattern
- Abstração da camada de persistência
- Interfaces definidas no domínio
- Implementações concretas na infraestrutura
- Facilita a troca de banco de dados

### 3. Use Case Pattern
- Encapsulamento das regras de negócio
- Coordenação entre entidades e repositórios
- Fluxo de dados unidirecional
- Facilita a testabilidade

### 4. DTO Pattern
- Separação entre modelos de domínio e modelos de API
- Validação de dados de entrada
- Controle sobre o que é exposto
- Mapeamento entre camadas

### 5. Dependency Injection
- Injeção de dependências via construtor
- Facilita a testabilidade
- Reduz o acoplamento
- Permite a troca de implementações

### 6. Unit of Work
- Gerenciamento de transações
- Consistência dos dados
- Rollback automático em caso de erro
- Isolamento de operações

## Estrutura do Projeto

```
src/
├── application/         # Camada de aplicação
│   ├── dtos/            # Data Transfer Objects
│   ├── interfaces/      # Interfaces dos casos de uso
│   └── use_cases/       # Implementação dos casos de uso
├── domain/              # Camada de domínio
│   ├── entities/        # Entidades de domínio
│   ├── repositories/    # Interfaces dos repositórios
│   └── value_objects/   # Objetos de valor
├── infrastructure/      # Camada de infraestrutura
│   ├── database/        # Configurações do banco de dados
│   └── repositories/    # Implementações dos repositórios
└── presentation/        # Camada de apresentação
    ├── controllers/     # Controladores da API
    ├── middlewares/     # Middlewares
    └── validators/      # Validadores
```

## Camadas da Aplicação

### 1. Camada de Domínio
- Contém as regras de negócio centrais
- Independente de frameworks e bibliotecas externas
- Define as entidades principais:
  - `Farmer` (Produtor)
  - `Property` (Propriedade)
  - `Crop` (Cultura)

### 2. Camada de Aplicação
- Implementa os casos de uso do sistema
- Coordena o fluxo de dados entre as camadas
- Principais casos de uso:
  - Gerenciamento de produtores (CRUD)
  - Gerenciamento de propriedades
  - Gerenciamento de culturas
  - Dashboard com métricas

### 3. Camada de Infraestrutura
- Implementa as interfaces definidas no domínio
- Gerencia a persistência de dados
- Configurações do banco de dados
- Implementações concretas dos repositórios

### 4. Camada de Apresentação
- Expõe a API REST
- Gerencia requisições e respostas
- Implementa validações de entrada
- Trata erros e exceções

## Fluxo de Dados

1. **Requisição HTTP** → Controller
2. **Controller** → Caso de Uso
3. **Caso de Uso** → Repositório
4. **Repositório** → Banco de Dados
5. **Resposta** → Cliente

## Regras de Negócio

### Produtores
- Validação de CPF/CNPJ
- Documento único no sistema
- Nome obrigatório

### Propriedades
- Área total deve ser maior que zero
- Área agrícola não pode ser maior que área total
- Área de vegetação não pode ser maior que área total
- Estado e município obrigatórios

### Culturas
- Nome obrigatório
- Área deve ser maior que zero
- Área total de culturas não pode exceder área agrícola da propriedade

## Tecnologias Utilizadas

- **Framework**: FastAPI
- **ORM**: SQLAlchemy
- **Validação**: Pydantic
- **Banco de Dados**: PostgreSQL
- **Cache**: Redis
- **Autenticação**: JWT
- **Testes**: pytest
- **Documentação**: Swagger/OpenAPI
- **Containerização**: Docker

## Segurança

### Autenticação
- JWT (JSON Web Tokens) para autenticação
- Tokens com expiração
- Senhas hasheadas com bcrypt
- Proteção de rotas com middleware de autenticação

### Autorização
- Controle de acesso baseado em roles (admin/user)
- Validação de tokens em todas as rotas protegidas
- Middleware de autorização para verificação de permissões

## Performance

### Cache
- Redis para cache de dados frequentemente acessados
- Cache em endpoints de listagem e consulta
- Invalidação automática do cache em operações de escrita
- TTL (Time To Live) configurável por endpoint

### Logging
- Logs estruturados em arquivo
- Rotação de logs por tamanho e data
- Níveis de log configuráveis (DEBUG, INFO, WARNING, ERROR)
- Rastreamento de operações críticas

## Infraestrutura

### Execução Local
- PostgreSQL instalado localmente
- Redis instalado localmente
- Configurações via variáveis de ambiente
- Logs em arquivo local
- Cache em Redis local

### Execução via Docker
- Containers para todos os serviços
- Rede isolada entre containers
- Volumes persistentes
- Logs centralizados
- Cache em Redis containerizado

### Docker
- Containers para API, PostgreSQL e Redis
- Volumes persistentes para dados
- Rede isolada entre containers
- Variáveis de ambiente para configuração

### CI/CD
- Pipeline de integração contínua
- Testes automatizados
- Build e deploy automatizados
- Monitoramento de qualidade de código

## Convenções e Padrões

### Nomenclatura
- Classes: PascalCase
- Métodos e variáveis: snake_case
- Constantes: UPPER_SNAKE_CASE

### Código
- Docstrings em todas as classes e métodos
- Type hints em todas as funções
- Testes unitários para todos os casos de uso
- Logging para operações importantes

### Commits
- Mensagens em português
- Prefixo indicando o tipo de alteração
- Descrição clara das mudanças

## Próximos Passos

1. Implementar monitoramento com Prometheus/Grafana
2. Adicionar testes de integração
3. Implementar rate limiting
4. Adicionar documentação de API com ReDoc
5. Configurar backup automático do banco de dados

## Monitoramento

### Health Checks
- Endpoint `/health` para verificação de status
- Liveness probe para Kubernetes
- Readiness probe para Kubernetes
- Métricas de versão e timestamp

### Logging
- Logs estruturados em arquivo
- Rotação de logs por tamanho e data
- Níveis de log configuráveis (DEBUG, INFO, WARNING, ERROR)
- Rastreamento de operações críticas
- Logs de autenticação e autorização
- Logs de cache (hit/miss)
- Logs de performance

### Métricas
- Tempo de resposta
- Taxa de erros
- Uso de cache
- Uso de recursos
- Status de saúde 