# Plano de Tarefas para Desenvolvimento do Projeto TechAgro

## Fase 1. Preparação do Ambiente
- [x] Configurar repositório Git e versionamento.
- [x] Definir e documentar variáveis de ambiente sensíveis (.env.example).
- [x] Configurar Docker e Docker Compose para FastAPI, PostgreSQL e Redis.
- [x] Configurar ferramentas de lint (Ruff), formatação (Black) e tipagem (Mypy).
- [x] Configurar pytest para testes automatizados.

## 2. Estrutura Inicial do Projeto 
** (ADR 1: Escolha de estrategia DDD / Clean Archicteture para separar negocio de frameworks) **

- [x] Criar estrutura de diretórios conforme Clean Architecture:
  - `src/core/domain/`
  - `src/core/application/`
  - `src/infrastructure/`
  - `src/presentation/api/`
- [x] Adicionar arquivos README e documentação inicial em cada camada.

## 3. Modelagem do Domínio (Core)
- [x] Definir entidades: Produtor, Fazenda.
- [x] Definir entidades: Safra, Cultura.
- [x] Definir objetos de valor: CPF/CNPJ, Área, Endereço.
- [x] Definir agregados e raízes de agregados.
- [x] Implementar exceções de domínio.
- [x] Implementar serviços de domínio se necessário.

## 4. Camada de Aplicação (Application)
- [ ] Definir interfaces (ports) de repositórios e serviços.
- [ ] Implementar casos de uso:
  - [ ] Cadastro, edição e exclusão de produtores.
  - [ ] Cadastro e edição de fazendas.
  - [ ] Cadastro de culturas e safras.
  - [ ] Validação de CPF/CNPJ.
  - [ ] Validação de áreas.
- [ ] Definir DTOs (Pydantic) para entrada e saída.

## 5. Infraestrutura (Infrastructure)
- [ ] Implementar repositórios concretos usando SQLAlchemy para PostgreSQL.
- [ ] Configurar conexão e migração de banco de dados.
- [ ] Implementar adaptadores para serviços externos (se necessário).
- [ ] Configurar logging e utilitários.

## 6. Camada de Apresentação/API (Presentation)
- [ ] Implementar routers FastAPI para endpoints RESTful.
- [ ] Implementar schemas Pydantic para validação e serialização.
- [ ] Configurar injeção de dependências (DI) dos casos de uso e repositórios.
- [ ] Implementar tratamento de erros e respostas HTTP adequadas.

## 7. Testes
- [ ] Escrever testes unitários para entidades, casos de uso e repositórios.
- [ ] Escrever testes de integração para endpoints da API.
- [ ] Escrever testes end-to-end (E2E) para fluxos principais.

## 8. Dashboard e Relatórios (ADR 1: Usar Django para acelerar um ambiente Admin)
- [ ] Implementar endpoints para dashboard:
  - [ ] Total de fazendas cadastradas.
  - [ ] Total de hectares registrados.
  - [ ] Gráficos de pizza por estado, cultura e uso do solo.
- [ ] Implementar lógica de agregação e consulta para relatórios.

## 9. Observabilidade e Segurança ( ADR 2: Usar Opentelemitry com Docker-compose projeto tempo )
- [ ] Implementar logging estruturado.
- [ ] Implementar autenticação e autorização (JWT).
- [ ] Validar entradas rigorosamente.
- [ ] Proteger contra vulnerabilidades comuns de API.

## 10. Documentação e Entrega
- [ ] Documentar endpoints com OpenAPI/Swagger.
- [ ] Atualizar README com instruções de uso, build e testes.
- [ ] Adicionar exemplos de payloads e respostas.
- [ ] Garantir cobertura de testes e qualidade do código.
- [ ] Publicar repositório e entregar link conforme instruções.

## 11. Bônus
- [ ] Implementar Django apenas para User Admin (CRUD visual interno, opcional).

---

Este plano segue os requisitos do desafio, Clean Architecture, DDD, SOLID e boas práticas de Python, garantindo escalabilidade, manutenibilidade e testabilidade.
