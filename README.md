# Brain Agriculture v2

Solução fullstack para cadastro de produtores rurais, fazendas, safras/culturas e dashboard consolidado — entrega do teste técnico.

**Stack:** Node.js 24 · NestJS (API) · React + Vite (web) · PostgreSQL · Prisma · Docker Compose · npm workspaces

## Pré-requisitos

- **Docker + Docker Compose v2** (caminho principal)
- Alternativa de desenvolvimento no host: Node.js **24.x** (`engines`: `>=24 <25`) e npm **10+**

## Forma principal: Docker Compose

Sobe PostgreSQL, API (migrations no boot) e web (nginx + SPA) com um comando:

```bash
cp .env.example .env   # opcional — defaults do Compose já funcionam
docker compose up --build
```

Dados demonstrativos no dashboard (seed):

```bash
SEED_ON_START=1 docker compose up --build
```

Ou, com a stack já no ar:

```bash
docker compose exec api node apps/api/prisma/seed.mjs
```

### URLs (Compose)

| Recurso | URL |
| --- | --- |
| Web (SPA + proxy `/api`) | http://localhost:8080 |
| API (direto) | http://localhost:3000/api/v1 |
| Health | http://localhost:3000/api/v1/health |
| Swagger UI | http://localhost:8080/docs ou http://localhost:3000/docs |
| OpenAPI | http://localhost:8080/openapi.json |

Portas ajustáveis via `.env`: `WEB_PORT`, `API_PORT`, `POSTGRES_PORT`.

Parar:

```bash
docker compose down
```

---

## Alternativa: desenvolvimento no host (hot reload)

Útil para iterar na API/web com Vite/Nest em watch. O Compose pode subir **somente** o Postgres:

```bash
npm ci
cp .env.example .env
docker compose up -d postgres
npm run prisma:generate
npm run prisma:migrate:deploy
npm run prisma:seed            # opcional
# SEED_FORCE=1 npm run prisma:seed
```

Em dois terminais (ou `npm run dev`):

```bash
npm run dev:api   # API em http://localhost:3000
npm run dev:web   # Web em http://localhost:5173
```

Variáveis em [`.env.example`](.env.example). Schema/migrations: [`apps/api/prisma/README.md`](apps/api/prisma/README.md).

O seed é idempotente. Em desenvolvimento, o Vite faz proxy de `/api` para a API — prefira `http://localhost:5173` (ou `127.0.0.1`).

Exportar OpenAPI versionado:

```bash
npm run openapi:export
```

Artefato: [`docs/openapi.json`](docs/openapi.json).

## Qualidade e testes

No host (requer Node 24 + Postgres acessível conforme `.env`):

```bash
npm run lint
npm run typecheck
npm test
```

Smoke opcional (API já no ar, após migrate):

```bash
node tests/smoke/fullstack-smoke.mjs
```

Suítes adicionais: `npm run test:api`, `npm run test:persistence`.

## O que a solução cobre

- CRUD de produtores com validação de CPF/CNPJ
- Fazendas por produtor, com regra de áreas (agricultável + vegetação ≤ total)
- Áreas em hectares como strings decimais com **no máximo 2 casas fracionárias** (API + UI); textos livres com teto de 120 caracteres
- Formulário de fazenda com UF (27 estados), autocomplete de cidade via IBGE, cálculo assistido da área restante e bloqueio de salvar se a soma exceder o total
- Detalhe da fazenda com resumo de áreas (uso/restante + barra), safras compactas e culturas em chips
- Safras/culturas: menu de ações por safra, adição de cultura em modal, remoção só em modo de edição
- Dashboard: totais de fazendas/hectares (exibição até 2 casas) e pizzas por estado, cultura e uso do solo
- Frontend React integrado à API REST (branding verde, breadcrumbs, ícones de ação, capa no detalhe do produtor, erros de documento em português)
- Distribuição via Docker Compose (Postgres + API + web)

Enunciado original: [`docs/requirements/challenge-readme.md`](docs/requirements/challenge-readme.md).

## Arquitetura (resumo)

```text
apps/api              NestJS modular monolith + Prisma (+ Dockerfile)
apps/api/prisma       schema e migrations
apps/web              React SPA (+ nginx Dockerfile)
docs/                 PRD, arquitetura, OpenAPI, specs
docker-compose.yml    Postgres + API + web
tests/smoke/          smoke fullstack opcional
```

Fluxo Compose: **Browser → web (:8080) → `/api` proxy → API → PostgreSQL**.  
Logs estruturados em stdout com `requestId` (`x-request-id`); erros HTTP usam envelope uniforme.

### Decisões relevantes

- **Modular monolith** intencional: um processo API, módulos por domínio.
- **Sem autenticação**: fora dos requisitos do desafio; adequado apenas para avaliação local.
- **Cloud/deploy público**: bônus do enunciado — **não implementado** (sem URL pública; Compose local cobre distribuição).
- **Docker Compose**: caminho principal de execução; npm no host permanece para desenvolvimento com hot reload.
- **Geografia na UI**: select de UF + sugestões de município (IBGE) no frontend; API continua com `city`/`state` texto livre — ver [ADR-001](docs/architecture/decisions/001-brazilian-geo-ux.md).
- **Polish de UI / áreas**: assistência de cálculo de área e padrões visuais — ver [ADR-002](docs/architecture/decisions/002-ui-polish-and-area-assist.md).
- **Detalhe da fazenda**: hierarquia visual Fazenda → Safra → Cultura (resumo de áreas, cards compactos, modal de cultura) — ver [ADR-003](docs/architecture/decisions/003-farm-detail-hierarchy-ux.md).
- **Limites de entrada**: escala decimal de áreas (≤2 casas) e `maxLength` em textos livres/documento — ver [ADR-004](docs/architecture/decisions/004-input-constraints-and-area-scale.md).

## Documentação adicional

| Documento | Conteúdo |
| --- | --- |
| [`docs/prd.md`](docs/prd.md) | Requisitos e escopo de produto |
| [`docs/architecture.md`](docs/architecture.md) | Arquitetura, diagramas e decisões |
| [`docs/architecture/decisions/`](docs/architecture/decisions/) | ADRs (mudanças pós-baseline) |
| [`docs/front-end-spec.md`](docs/front-end-spec.md) | Spec de UX / frontend |
| [`docs/openapi.json`](docs/openapi.json) | Contrato OpenAPI exportado |
| [`apps/api/prisma/README.md`](apps/api/prisma/README.md) | Persistência e migrations |
| [`docs/requirements/challenge-readme.md`](docs/requirements/challenge-readme.md) | Enunciado original do teste |

## Troubleshooting rápido

- **Compose build lento na 1ª vez:** normal (npm ci + Prisma + Vite). Depois use cache de camadas.
- **API unhealthy:** `docker compose logs api` — confira `DATABASE_URL` (host `postgres` no Compose) e health do Postgres.
- **Portas:** web `8080`, API `3000`, Postgres `5432` (ver `.env`).
- **Node no host:** use Node 24 (`node -v`) apenas no caminho npm.
- **API sem `DATABASE_URL` no host:** `.env` na raiz do repositório.
- **Sugestões de cidade indisponíveis:** o formulário de fazenda chama o IBGE no browser; sem rede, digite a cidade manualmente (ADR-001).
