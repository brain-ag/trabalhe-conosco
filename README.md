# Brain Agriculture v2

Solução fullstack para cadastro de produtores rurais, fazendas, safras/culturas e dashboard consolidado — entrega do teste técnico.

**Stack:** Node.js 24 · NestJS (API) · React + Vite (web) · PostgreSQL · Prisma · npm workspaces

## Pré-requisitos

- Node.js **24.x** (`engines`: `>=24 <25`)
- npm **10+** (incluído no Node 24)
- Docker + Docker Compose v2 (apenas para o PostgreSQL local)

## Setup rápido

```bash
npm ci
cp .env.example .env
docker compose up -d postgres
npm run prisma:generate
npm run prisma:migrate:deploy
```

Variáveis locais estão documentadas em [`.env.example`](.env.example). Detalhes de schema/migrations: [`apps/api/prisma/README.md`](apps/api/prisma/README.md).

## Executar a aplicação

Em dois terminais (ou use `npm run dev` para ambos os workspaces):

```bash
npm run dev:api   # API em http://localhost:3000
npm run dev:web   # Web em http://localhost:5173
```

### URLs locais

| Recurso | URL |
| --- | --- |
| Web (SPA) | http://localhost:5173 |
| API (prefixo) | http://localhost:3000/api/v1 |
| Health | http://localhost:3000/api/v1/health |
| Swagger UI | http://localhost:3000/docs |
| OpenAPI (runtime) | http://localhost:3000/openapi.json |
| OpenAPI (versionado) | [`docs/openapi.json`](docs/openapi.json) |

Exportar/atualizar o artefato versionado:

```bash
npm run openapi:export
```

## Qualidade e testes

```bash
npm run lint
npm run typecheck
npm test
```

Com a API já no ar (após migrate), smoke opcional do fluxo Producer → Farm → Harvest → Crop → Dashboard (inclui 409 e cleanup):

```bash
node tests/smoke/fullstack-smoke.mjs
```

Suítes adicionais, se necessário: `npm run test:api`, `npm run test:persistence`.

## O que a solução cobre

- CRUD de produtores com validação de CPF/CNPJ
- Fazendas por produtor, com regra de áreas (agricultável + vegetação ≤ total)
- Safras e culturas por fazenda
- Dashboard: totais de fazendas/hectares e pizzas por estado, cultura e uso do solo
- Frontend React integrado à API REST

Popule dados pela UI ou pela API; não há seed demonstrativo.

Enunciado original do desafio: [`docs/requirements/challenge-readme.md`](docs/requirements/challenge-readme.md).

## Arquitetura (resumo)

Monorepo npm workspaces:

```text
apps/api              NestJS modular monolith + Prisma
apps/api/prisma       schema e migrations
apps/web              React SPA (Redux Toolkit, Emotion, Recharts)
docs/                 PRD, arquitetura, OpenAPI, specs
tests/smoke/          smoke fullstack opcional
```

Fluxo: **Web → API REST (`/api/v1`) → PostgreSQL**. Logs estruturados em stdout com `requestId` (`x-request-id`); erros HTTP usam envelope uniforme com `code`, `message`, `details` e `requestId`.

### Decisões relevantes

- **Modular monolith** intencional: um processo API, módulos por domínio — simplicidade operacional adequada ao escopo do teste.
- **Sem autenticação**: fora dos requisitos do desafio; adequado apenas para avaliação local.
- **Cloud/deploy**: bônus do enunciado, não implementado.
- **Docker Compose**: sobe apenas o PostgreSQL; API e web rodam via npm no host (caminho validado na entrega).

## Documentação adicional

| Documento | Conteúdo |
| --- | --- |
| [`docs/prd.md`](docs/prd.md) | Requisitos e escopo de produto |
| [`docs/architecture.md`](docs/architecture.md) | Arquitetura, diagramas e decisões |
| [`docs/front-end-spec.md`](docs/front-end-spec.md) | Spec de UX / frontend |
| [`docs/openapi.json`](docs/openapi.json) | Contrato OpenAPI exportado |
| [`apps/api/prisma/README.md`](apps/api/prisma/README.md) | Persistência e migrations |
| [`docs/requirements/challenge-readme.md`](docs/requirements/challenge-readme.md) | Enunciado original do teste |

## Troubleshooting rápido

- **Node errado:** use Node 24 (`node -v`). Versões anteriores a 24 falham nos `engines` / toolchain.
- **Postgres:** `docker compose ps` deve mostrar `agro-brain-postgres` healthy antes das migrations.
- **Portas:** API `3000`, web `5173`, Postgres `5432` (ver `.env`).
- **API sem `DATABASE_URL`:** confirme que `.env` está na raiz do repositório (a API carrega esse arquivo no boot).
