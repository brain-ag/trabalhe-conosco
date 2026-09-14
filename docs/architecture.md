# Brain Agriculture v2 Fullstack Architecture Document

## Introduction

Este documento define a arquitetura fullstack do Brain Agriculture v2, cobrindo backend, frontend, persistência, integração, execução local e preocupações transversais. Ele será a fonte de verdade técnica para orientar a implementação posterior, sempre subordinado ao `README.md` como fonte original do desafio e ao `docs/prd.md` como formalização dos requisitos de produto.

A arquitetura busca uma solução correta, simples, testável e fácil de avaliar. As decisões serão rastreadas aos requisitos existentes e evitarão tecnologias, padrões ou funcionalidades que não tragam benefício concreto ao escopo do teste técnico.

### Starter Template or Existing Project

N/A — projeto greenfield. Não há aplicação existente nem starter template definido. A estrutura inicial será concebida a partir da stack aprovada no PRD, sem adotar um starter externo como restrição arquitetural.

A especificação complementar de UX/frontend está em `docs/front-end-spec.md`. As decisões de frontend deste documento derivam do README e do PRD; detalhes estritamente visuais e de experiência foram refinados pelo UX Design Expert sem alterar os requisitos funcionais nem os contratos arquiteturais aqui definidos.

### Change Log

| Data | Versão | Descrição | Autor |
| --- | --- | --- | --- |
| 2026-09-09 | 0.1 | Início do documento de arquitetura fullstack | Aria (Architect) |
| 2026-09-09 | 1.0 | Arquitetura consolidada e validada pelo architect-checklist | Aria (Architect) |
| 2026-09-11 | 1.1 | Compose fullstack (Postgres + API + web) como caminho principal; cloud continua bônus fora de escopo | Dex (Dev) |
| 2026-09-13 | 1.2 | ADR-004: escala decimal ≤2 casas e maxLength de textos; DEC-006/016 | Delivery |

## High Level Architecture

### Technical Summary

O Brain Agriculture v2 será uma solução fullstack em monorepo, composta por uma SPA React e uma API REST NestJS conectada ao PostgreSQL por Prisma. O backend será um monólito modular: um único processo implantável organizado por módulos de domínio, preservando regras de negócio fora dos controllers e do transporte HTTP. Frontend e API permanecem componentes executáveis distintos. O frontend consumirá exclusivamente o contrato REST documentado por OpenAPI, usando Redux Toolkit apenas para estado remoto ou compartilhado que beneficie múltiplas telas. PostgreSQL executará persistência transacional e agregações do dashboard; não haverá cache, mensageria ou serviços distribuídos no escopo inicial. O caminho principal de execução é Docker Compose (PostgreSQL + API + web); desenvolvimento com hot reload no host via `dev:api` / `dev:web` permanece documentado no `README.md`.

Em conformidade com a Constitution do AIOS, os incrementos de backend deverão estar operacionais e verificáveis por CLI — comandos do projeto, testes e chamadas HTTP reproduzíveis — antes da construção das telas correspondentes. Isso não cria um produto CLI adicional; define apenas a ordem e a forma de validação dos incrementos.

### Platform and Infrastructure Choice

Foram consideradas três alternativas:

| Alternativa | Vantagens | Desvantagens | Classificação |
| --- | --- | --- | --- |
| Docker Compose fullstack (Postgres + API + web) | Reprodutível, atende “distribuir com Docker”, um comando para avaliar | Não é HA nem escala horizontal de produção | Recomendada e caminho principal |
| Compose só Postgres + API/web via npm no host | Hot reload rápido no desenvolvimento | Exige Node 24 no host | Alternativa de desenvolvimento |
| Frontend, API e PostgreSQL em serviços gerenciados / nuvem pública | Facilita acesso via internet (bônus) | TLS, DNS, segredos, custo e operação | Bônus fora do escopo atual |

**Platform:** Docker Compose sobe PostgreSQL, API NestJS e web (nginx + SPA). Imagens em `apps/api/Dockerfile` e `apps/web/Dockerfile`. Desenvolvimento no host com Node 24 permanece como alternativa.

**Key Services:** frontend React, API NestJS e PostgreSQL; a API aplica `prisma migrate deploy` no entrypoint. Seed demonstrativo é opcional (`SEED_ON_START` ou comando documentado).

**Deployment Host and Regions:** não definido. Deploy em nuvem (URL pública) é bônus do enunciado e permanece **fora da implementação** — a distribuição pedida é coberta pelo Compose local.

### Repository Structure

**Structure:** monorepo com aplicações `web` e `api`, documentação e configurações compartilhadas no mesmo repositório.

**Monorepo Tool:** npm workspaces, sem orquestrador adicional inicialmente. Scripts na raiz oferecem uma interface única para instalação, desenvolvimento, lint, typecheck, testes, build e migrations Prisma.

**Package Organization:** `apps/api` concentra o monólito modular NestJS; `apps/web` concentra a SPA React; um pacote compartilhado só deverá existir quando houver artefato realmente compartilhado. O contrato entre aplicações será OpenAPI. Entidades de domínio, modelos Prisma e tipos internos de persistência não serão compartilhados com o frontend.

### Scope Boundaries

Autenticação, autorização, integrações com APIs externas e processamento assíncrono distribuído não são necessários para os requisitos atuais. Permanecem fora do escopo até que uma necessidade de produto explícita os justifique.

### High Level Architecture Diagram

```mermaid
flowchart LR
    User[Usuário operacional] --> Web[React SPA]
    Evaluator[Avaliador / CLI] --> RootScripts[Scripts npm e Docker Compose]
    Evaluator --> ApiDocs[Swagger UI / OpenAPI]
    Evaluator --> Api
    RootScripts --> Web
    RootScripts --> Api[NestJS REST API]
    RootScripts --> Db[(PostgreSQL)]
    Web -->|HTTP JSON| Api
    ApiDocs --> Api
    Api --> Application[Casos de uso e regras de domínio]
    Application --> Persistence[Repositórios Prisma]
    Persistence --> Db
    Api --> Logs[Logs estruturados em stdout]
```

### Architectural Patterns

- **Modular monolith:** um único backend implantável, dividido por capacidades de negócio — reduz complexidade operacional e mantém fronteiras claras.
- **Layered boundaries inside each module:** apresentação HTTP, aplicação/domínio e persistência têm responsabilidades distintas — protege regras de negócio contra detalhes de NestJS, REST e Prisma.
- **Use-case-oriented application services:** operações com regra ou coordenação explícita serão representadas como casos de uso; CRUD trivial não receberá abstrações extras sem benefício.
- **Pragmatic repository boundary:** acesso ao Prisma fica isolado da regra de negócio quando isso melhora testes, preserva invariantes ou concentra consultas; não haverá interface e implementação duplicadas por cerimônia.
- **Contract-first REST:** OpenAPI documenta o contrato consumido pelo frontend e pelos avaliadores — reduz divergência entre aplicações e facilita testes de integração.
- **Feature-oriented React:** páginas, estado e integração são agrupados por funcionalidade; componentes visuais reutilizáveis ficam separados apenas quando houver reuso real.
- **Redux Toolkit selectively:** estado servidor/compartilhado usa Redux Toolkit, preferencialmente RTK Query; estado efêmero de formulário e apresentação permanece local.
- **Database-backed reporting:** métricas do dashboard usam `COUNT`, `SUM` e `GROUP BY` no PostgreSQL — evita sincronização, cache e infraestrutura desnecessários.
- **Synchronous request/response:** frontend e API se integram por HTTP síncrono; não há requisito que justifique eventos, filas ou processamento assíncrono distribuído.

## Tech Stack

Esta tabela é a baseline tecnológica para a implementação. Versões patch serão fixadas pelo lockfile quando a fundação do projeto for criada; upgrades posteriores exigirão validação dos quality gates. A escolha evita TypeScript 6.0 e Prisma 8 neste primeiro ciclo porque ambos introduzem transições relevantes e recentes, enquanto TypeScript 5.9 e Prisma 7 permanecem suportados e suficientes para o desafio.

### Technology Stack Table

| Categoria | Tecnologia | Versão baseline | Propósito | Racional |
| --- | --- | --- | --- | --- |
| Runtime | Node.js | 24.x LTS | Executar ferramentas e API | Linha LTS compatível com NestJS, Prisma e Vite |
| Linguagem frontend | TypeScript | 5.9.x | Tipagem da SPA | Compatibilidade madura com a stack escolhida |
| Framework frontend | React | 19.2.x | SPA operacional e dashboard | Requisito do README e versão estável atual |
| Build frontend | Vite | 8.1.x | Dev server, type-aware build e bundle | Ferramenta simples para SPA React sem framework fullstack adicional |
| Roteamento frontend | React Router | 7.x | Rotas de dashboard e gestão | Roteamento client-side explícito e desacoplado do estado global |
| Estado e API client | Redux Toolkit + RTK Query | 2.x | Estado compartilhado, fetching e invalidação | Atende Redux com menos código manual e trata ciclo remoto de forma uniforme |
| Formulários | React Hook Form | 7.x | Estado e submissão de formulários | Mantém estado transitório fora do Redux e reduz renderizações |
| Validação frontend | Zod | 4.x | Feedback imediato e schemas de formulário | Tipagem e composição simples; validação frontend não substitui backend/domínio |
| CSS-in-JS | Emotion | 11.x | Estilos, tema e componentes estilizados | Atende requisito do README com boa integração TypeScript |
| Gráficos | Recharts | 3.x | Gráficos de pizza do dashboard | API declarativa sobre React e escopo suficiente para as três visualizações |
| Testes frontend | Jest + React Testing Library | 30.x + 16.x | Testes de comportamento de componentes e páginas | Ferramentas exigidas pelo README |
| Linguagem backend | TypeScript | 5.9.x | API e domínio | Mesma linguagem da solução, sem compartilhar modelos internos |
| Framework backend | NestJS | 12.x | API REST modular | Opção Node aceita pelo README e preferência do projeto |
| API | REST + OpenAPI | HTTP/JSON + OpenAPI 3.0 | Contrato frontend/backend | Exigência do README e interface simples para avaliação |
| Validação HTTP | class-validator + class-transformer | Baseline compatível com NestJS 12 | Validar e transformar DTOs | Integração direta com `ValidationPipe`; invariantes permanecem no domínio |
| ORM | Prisma ORM | 7.10.x | Persistência, migrations e acesso tipado | Preferência do projeto; versão estável suportada e menos disruptiva que a linha 8 inicial |
| Banco de dados | PostgreSQL | 18.x | Persistência e agregações | Exigência do README; versão suportada atual |
| Testes backend | Jest + Supertest | 30.x + 7.x | Testes unitários e integração HTTP | Integração convencional com NestJS e foco no comportamento |
| Logging | Logger do NestJS em JSON para stdout | NestJS 12.x | Logs estruturados | Evita dependência externa sem perder estrutura e contexto básico |
| Package manager | npm workspaces | npm incluído no Node 24 | Monorepo e scripts raiz | Menor quantidade de ferramentas adicionais |
| Containers | Docker + Docker Compose | Compose v2 | Distribuição local fullstack (Postgres + API + web) | Exigência do backend; Compose é o caminho principal |
| Autenticação | N/A | N/A | — | Fora do escopo do README e do PRD |
| Cache | Nenhum | N/A | — | Sem necessidade comprovada; PostgreSQL atende o dashboard inicial |
| File storage | Nenhum | N/A | — | O produto não manipula arquivos |
| IaC | Nenhuma | N/A | — | Deploy em nuvem é bônus, não requisito |
| CI/CD | Não obrigatório nesta arquitetura | N/A | — | Pode ser evolução posterior; não substitui os comandos locais de qualidade |
| Monitoramento externo | Nenhum | N/A | — | Logs estruturados locais são proporcionais ao teste técnico |

### Version Selection Notes

- Node.js 24 é uma linha LTS; versões Current não serão usadas como baseline.
- React 19.2 é a linha estável atual e Vite 8 é compatível com o runtime Node selecionado.
- TypeScript 5.9 é mantido deliberadamente apesar da disponibilidade do 6.0, reduzindo risco de transição durante o teste.
- Prisma 7.10 permanece suportado e oferece o fluxo conhecido de schema, client e migrations. Prisma 8 poderá ser reavaliado depois que sua nova arquitetura e workflow estiverem maduros no ecossistema NestJS.
- PostgreSQL deve usar a última versão patch disponível da linha 18 na imagem Docker.

Fontes técnicas consultadas em 2026-09-09: [Node.js Releases](https://nodejs.org/en/about/previous-releases), [React Versions](https://react.dev/versions), [NestJS Migration Guide](https://docs.nestjs.com/migration-guide), [Prisma 7 Upgrade Guide](https://www.prisma.io/docs/orm/v6/more/upgrades/to-v7), [Prisma 8 Overview](https://docs.prisma.io/docs/orm), [PostgreSQL Versioning Policy](https://www.postgresql.org/support/versioning/), [Vite 8 Announcement](https://vite.dev/blog/announcing-vite8), [Redux Toolkit](https://redux-toolkit.js.org/introduction/why-rtk-is-redux-today), [Jest 30](https://jestjs.io/blog) e [React Testing Library](https://testing-library.com/docs/react-testing-library/intro/).

## Data Models

O modelo separa a hierarquia operacional do vocabulário de culturas. `Producer`, `Farm` e `Harvest` formam relações um-para-muitos. `Harvest` e `Crop` formam uma relação muitos-para-muitos, materializada por `HarvestCrop`, porque uma safra aceita várias culturas e a mesma cultura pode aparecer em safras diferentes. A associação não possui atributos de produção ou área plantada, pois esses dados não constam no README.

Tipos apresentados nesta seção descrevem o contrato arquitetural, não uma implementação. Identificadores são representados como UUID em string. Áreas atravessam a API como strings decimais para evitar perda de precisão binária; conversão, cálculo e persistência usam representação decimal apropriada no backend.

### Producer

**Purpose:** representar a pessoa produtora rural identificada por exatamente um CPF ou CNPJ.

**Key Attributes:**

- `id: string` — UUID.
- `documentType: 'CPF' | 'CNPJ'` — valor derivado do documento normalizado; não constitui uma segunda fonte persistida de verdade.
- `document: string` — somente dígitos no contrato persistido e nas respostas.
- `name: string` — nome obrigatório do produtor.
- `createdAt: string` — instante ISO 8601 de criação.
- `updatedAt: string` — instante ISO 8601 da última alteração.

```typescript
interface Producer {
  id: string;
  documentType: 'CPF' | 'CNPJ';
  document: string;
  name: string;
  createdAt: string;
  updatedAt: string;
}
```

**Relationships:**

- Possui zero ou muitas `Farm`.
- Cada `Farm` pertence a exatamente um `Producer`.

### Farm

**Purpose:** representar uma propriedade rural e suas áreas em hectares.

**Key Attributes:**

- `id: string` — UUID.
- `producerId: string` — produtor proprietário.
- `name: string` — nome da fazenda.
- `city: string` — cidade normalizada por trim; transporte limitado a 120 caracteres (ADR-004). Sem catálogo geográfico obrigatório na API; o frontend pode sugerir municípios via IBGE (ADR-001).
- `state: string` — estado obrigatório, normalizado por trim; transporte limitado a 2 caracteres (ADR-004). A API não impõe catálogo de UFs; o frontend recomenda UF via select das 27 UFs (ADR-001).
- `totalArea: string` — hectares em string decimal com no máximo 2 casas fracionárias (ADR-004).
- `agriculturalArea: string` — hectares agricultáveis em string decimal com no máximo 2 casas fracionárias (ADR-004).
- `vegetationArea: string` — hectares de vegetação em string decimal com no máximo 2 casas fracionárias (ADR-004).
- `createdAt: string` e `updatedAt: string` — instantes ISO 8601.

```typescript
interface Farm {
  id: string;
  producerId: string;
  name: string;
  city: string;
  state: string;
  totalArea: string;
  agriculturalArea: string;
  vegetationArea: string;
  createdAt: string;
  updatedAt: string;
}
```

**Relationships:**

- Pertence a exatamente um `Producer`.
- Possui zero ou muitas `Harvest`.

### Harvest

**Purpose:** representar uma safra no contexto de uma fazenda, identificada por um rótulo simples como “Safra 2021”, sem modelar calendário agrícola.

**Key Attributes:**

- `id: string` — UUID.
- `farmId: string` — fazenda da safra.
- `label: string` — rótulo obrigatório da safra.
- `labelKey: string` — chave técnica conservadora para evitar duplicatas óbvias dentro da mesma fazenda; não é exposta como dado de negócio.
- `createdAt: string` e `updatedAt: string` — instantes ISO 8601.

```typescript
interface Harvest {
  id: string;
  farmId: string;
  label: string;
  createdAt: string;
  updatedAt: string;
}
```

**Relationships:**

- Pertence a exatamente uma `Farm`.
- Associa zero ou muitas `Crop` por `HarvestCrop`.

### Crop

**Purpose:** representar uma cultura reutilizável, criada sob demanda a partir de texto informado pelo usuário; não é um catálogo fechado nem possui CRUD independente.

**Key Attributes:**

- `id: string` — UUID.
- `name: string` — nome de exibição, por exemplo “Soja”.
- `normalizedName: string` — chave técnica conservadora para comparação, agrupamento e unicidade; preserva acentos e não é usada para apresentação.
- `createdAt: string` e `updatedAt: string` — instantes ISO 8601.

```typescript
interface Crop {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
}
```

**Relationships:**

- Participa de zero ou muitas `Harvest` por `HarvestCrop`.

### HarvestCrop

**Purpose:** materializar a associação muitos-para-muitos entre safra e cultura sem inventar atributos de plantio não solicitados.

**Key Attributes:**

- `harvestId: string` — safra associada.
- `cropId: string` — cultura associada.
- `createdAt: string` — instante ISO 8601 da associação.

```typescript
interface HarvestCrop {
  harvestId: string;
  cropId: string;
  createdAt: string;
}
```

**Relationships:**

- Pertence a exatamente uma `Harvest` e uma `Crop`.
- O par `harvestId + cropId` é único, impedindo repetição da mesma cultura na mesma fazenda/safra.

### Domain Relationship Diagram

```mermaid
classDiagram
    Producer "1" --> "0..*" Farm : owns
    Farm "1" --> "0..*" Harvest : has
    Harvest "1" --> "0..*" HarvestCrop : includes
    Crop "1" --> "0..*" HarvestCrop : appears in
```

### Normalization Rules

- **CPF/CNPJ:** remover caracteres de formatação, armazenar apenas dígitos, validar tamanho e algoritmo na aplicação. `documentType` é derivado: 11 dígitos correspondem a CPF e 14 a CNPJ. Entradas com qualquer outro tamanho são inválidas.
- **Crop:** preservar `name` para apresentação. Construir `normalizedName` aplicando Unicode NFC, trim, colapso de espaços internos e comparação sem diferença entre maiúsculas/minúsculas. Acentos e pontuação não são removidos.
- **Harvest:** preservar `label` para apresentação. Construir `labelKey` com Unicode NFC, trim, colapso de espaços e comparação sem diferença entre maiúsculas/minúsculas. A chave é única somente junto de `farmId`, evitando duplicatas óbvias na mesma fazenda sem pressupor calendário global.
- **State:** aplicar trim, colapso de espaços e caixa consistente para armazenamento/apresentação. Limite de transporte de 2 caracteres (ADR-004), alinhado ao select de UF no frontend; **não** há catálogo geográfico server-side nem reconciliação de “SP” vs “São Paulo”.
- **City:** aplicar trim e colapso de espaços; limite de transporte de 120 caracteres (ADR-004); não introduzir catálogo de municípios.

### Area Value Semantics

- Campos de área são decimais finitos em hectares.
- A aplicação rejeita valores ausentes, não numéricos, negativos ou com **mais de 2 dígitos fracionários** (ADR-004 / DEC-006).
- O banco usa `NUMERIC`/`DECIMAL` sem precision/scale (sem typmod); o limite de 2 casas é de **contrato/domínio**, não do DDL.
- A invariável `agriculturalArea + vegetationArea <= totalArea` é aplicada no domínio antes da persistência e reforçada por `CHECK` no PostgreSQL.
- Igualdade e soma menor que a área total são válidas.
- A API representa áreas como strings decimais; o frontend não usa aritmética IEEE-754 para validar a invariável.
- No detalhe da fazenda e no dashboard, o frontend pode formatar/derivar uso/restante e percentuais **somente para apresentação** (ADR-003/ADR-004); a autoridade permanece no backend.

### Deletion Semantics

- Foreign keys usam `RESTRICT`/`NO ACTION` como padrão para impedir órfãos e cascades implícitas inesperadas.
- A exclusão de um produtor é uma operação explícita do agregado: um caso de uso transacional remove associações `HarvestCrop`, safras, fazendas e, por fim, o produtor. A interface deve pedir confirmação e comunicar que os dados vinculados serão removidos.
- Caso existam endpoints de exclusão de fazenda ou safra nos fluxos necessários, eles seguem a mesma limpeza explícita e transacional de seus descendentes.
- Não existe CRUD independente de `Crop`. Ao remover associações de uma safra, culturas sem qualquer associação restante são removidas na mesma transação, evitando lixo no catálogo.
- Uma falha em qualquer etapa provoca rollback integral.

### Model Decisions and Classification

| Decisão | Classificação | Justificativa |
| --- | --- | --- |
| Produtor possui CPF ou CNPJ válido | Requisito do README | Requisito explícito de cadastro e validação do documento |
| Documento é armazenado somente com dígitos | Decisão arquitetural necessária | Garante validação e unicidade consistentes sem alterar o dado de negócio |
| `documentType` é derivado, não persistido como fonte independente | Decisão arquitetural necessária | Evita estados incompatíveis entre tipo e quantidade de dígitos |
| Documento normalizado é único | Decisão arquitetural necessária | Evita duas identidades cadastrais iguais e resolve DEC-001 do PRD |
| Safra pertence a uma fazenda | Decisão arquitetural necessária | Preserva o contexto “culturas por fazenda/safra” do README |
| Safra pode existir sem culturas | Decisão arquitetural necessária | Interpreta literalmente a cardinalidade zero culturas por safra indicada no README |
| Rótulo de safra é único somente dentro da fazenda por chave conservadora | Decisão arquitetural necessária | Evita duplicatas óbvias sem modelar calendário não solicitado |
| Cultura é vocabulário aberto, criado sob demanda | Suposição documentada | O README fornece exemplos, mas não define catálogo fechado |
| Nome original da cultura é preservado e acentos não são removidos | Decisão arquitetural necessária | Mantém fidelidade de apresentação e normalização conservadora |
| `HarvestCrop` é associativa | Decisão arquitetural necessária | Resolve corretamente a relação muitos-para-muitos sem duplicar culturas |
| Mesma cultura não repete na mesma safra | Decisão arquitetural necessária | Sem atributos adicionais, duplicar a associação não representa informação nova |
| Mesma cultura pode aparecer em safras diferentes | Requisito do README | Culturas são registradas nas respectivas safras e podem reaparecer em outros ciclos |
| Áreas não podem ser negativas e respeitam a invariável de soma | Requisito do README + decisão necessária | A soma é explícita; rejeitar negativos evita valores inválidos sem impor máximo artificial |
| Estado não é limitado a UF de duas letras **na API** | Suposição documentada + ADR-001 | O README não determina formato; a UI recomenda UF, o backend permanece texto |
| Cidade sem catálogo obrigatório **na API** | Suposição documentada + ADR-001 | UI usa IBGE como sugestão; fallback manual e persistência livre |
| Exclusões descendentes são explícitas e transacionais | Decisão arquitetural necessária | Atende exclusão de produtor sem órfãos ou cascades implícitas |
| Culturas órfãs são removidas durante a desassociação | Decisão arquitetural necessária | Mantém o catálogo técnico sem criar operação de manutenção fora do escopo |

## API Specification

A API usa JSON sobre HTTP, prefixo `/api/v1` e OpenAPI 3.0. Não há autenticação no escopo. Recursos filhos são criados e listados sob seu pai para tornar o vínculo explícito; leitura, alteração e exclusão por identificador usam a rota direta do recurso. `Crop` não possui CRUD independente: a API expõe apenas associação e desassociação de culturas em uma safra.

### Resources and Endpoints

| Método | Endpoint | Finalidade | Sucesso |
| --- | --- | --- | --- |
| `GET` | `/health` | Readiness simples da aplicação, incluindo conectividade com PostgreSQL | `200` |
| `POST` | `/producers` | Criar produtor | `201` |
| `GET` | `/producers` | Listar produtores com paginação | `200` |
| `GET` | `/producers/{producerId}` | Obter produtor | `200` |
| `PATCH` | `/producers/{producerId}` | Alterar nome e/ou documento | `200` |
| `DELETE` | `/producers/{producerId}` | Excluir explicitamente o agregado do produtor | `204` |
| `POST` | `/producers/{producerId}/farms` | Criar fazenda para produtor | `201` |
| `GET` | `/producers/{producerId}/farms` | Listar fazendas do produtor | `200` |
| `GET` | `/farms/{farmId}` | Obter fazenda | `200` |
| `PATCH` | `/farms/{farmId}` | Alterar dados e áreas da fazenda | `200` |
| `DELETE` | `/farms/{farmId}` | Excluir fazenda e descendentes em transação explícita | `204` |
| `POST` | `/farms/{farmId}/harvests` | Criar safra | `201` |
| `GET` | `/farms/{farmId}/harvests` | Listar safras da fazenda | `200` |
| `GET` | `/harvests/{harvestId}` | Obter safra com culturas | `200` |
| `PATCH` | `/harvests/{harvestId}` | Alterar rótulo da safra | `200` |
| `DELETE` | `/harvests/{harvestId}` | Excluir safra e associações em transação explícita | `204` |
| `POST` | `/harvests/{harvestId}/crops` | Criar/reutilizar cultura e associá-la à safra | `201` |
| `GET` | `/harvests/{harvestId}/crops` | Listar culturas da safra | `200` |
| `DELETE` | `/harvests/{harvestId}/crops/{cropId}` | Desassociar cultura e limpar catálogo órfão | `204` |
| `GET` | `/dashboard` | Obter todos os totais e distribuições obrigatórios | `200` |

### Request DTOs

| DTO | Campos | Validações principais |
| --- | --- | --- |
| `CreateProducerRequest` | `document`, `name` | Documento obrigatório (máscara ≤ 18) contendo apenas dígitos ou pontuação conhecida de CPF/CNPJ; normalizado para dígitos e validado; nome não vazio após trim (≤ 120) |
| `UpdateProducerRequest` | `document?`, `name?` | Pelo menos um campo; mesmas regras da criação |
| `CreateFarmRequest` | `name`, `city`, `state`, `totalArea`, `agriculturalArea`, `vegetationArea` | Textos não vazios (`name`/`city` ≤ 120, `state` ≤ 2); áreas como strings decimais não negativas com ≤ 2 casas fracionárias; invariável da soma |
| `UpdateFarmRequest` | campos da criação opcionais | Pelo menos um campo; invariável calculada sobre o estado final completo |
| `CreateHarvestRequest` | `label` | Não vazio (≤ 120); chave normalizada não pode repetir na mesma fazenda |
| `UpdateHarvestRequest` | `label` | Mesma regra da criação |
| `AssociateCropRequest` | `name` | Não vazio (≤ 120); normalização conservadora; associação não pode repetir na safra |

Campos desconhecidos são rejeitados. DTOs HTTP verificam forma, tipos e campos obrigatórios; validações algorítmicas e invariantes são executadas pela aplicação/domínio. A normalização aceita apenas dígitos, whitespace periférico e os formatos conhecidos `000.000.000-00` ou `00.000.000/0000-00`. Letras, pontuação parcial ou símbolos inesperados são rejeitados antes da remoção da máscara; texto arbitrário nunca é convertido silenciosamente em documento válido.

### Response DTOs

- `ProducerResponse`: `id`, `documentType`, `document`, `name`, `createdAt`, `updatedAt`.
- `FarmResponse`: `id`, `producerId`, `name`, `city`, `state`, três áreas como strings decimais e timestamps.
- `HarvestResponse`: `id`, `farmId`, `label`, `crops` e timestamps.
- `CropResponse`: `id`, `name` e timestamps; chaves normalizadas permanecem internas.
- `PaginatedProducerResponse`: `items` e `meta` com `page`, `pageSize`, `totalItems`, `totalPages`.
- `DashboardResponse`: totais e três coleções de distribuição; base vazia retorna zeros e arrays vazios.

### Pagination

Somente a listagem global de produtores exige paginação inicial, pois é a coleção sem limite natural e pode crescer com o volume citado pelo desafio. Será usada paginação simples por página, com `page` e `pageSize` positivos. Limites operacionais concretos serão documentados no OpenAPI durante a implementação; não constituem regra de negócio. Listagens filhas não recebem paginação inicialmente para manter os fluxos simples. Adicionar parâmetros opcionais e metadados de paginação a essas coleções é uma evolução compatível caso volume observado justifique.

### Status Codes

| Código | Uso |
| --- | --- |
| `200 OK` | Consultas e alterações bem-sucedidas |
| `201 Created` | Criações e nova associação de cultura, com `Location` quando aplicável |
| `204 No Content` | Exclusões e desassociações concluídas |
| `400 Bad Request` | JSON/DTO inválido, CPF/CNPJ inválido ou violação de regra de domínio, incluindo áreas inválidas |
| `404 Not Found` | Recurso ou pai informado não existe |
| `409 Conflict` | Violação de unicidade ou conflito com o estado persistido |
| `500 Internal Server Error` | Falha inesperada sem exposição de detalhes internos |

### Error Contract

```typescript
interface ApiErrorResponse {
  error: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
    timestamp: string;
    requestId: string;
  };
}
```

`code` é estável e legível por máquina, por exemplo `INVALID_DOCUMENT`, `DOCUMENT_ALREADY_EXISTS`, `INVALID_FARM_AREAS`, `RESOURCE_NOT_FOUND` e `HARVEST_CROP_ALREADY_EXISTS`. Mensagens são seguras para exibição. `details` não inclui stack trace, SQL, documento completo ou dados internos. Violações `UNIQUE` do PostgreSQL são a autoridade final contra concorrência e são traduzidas pela camada de persistência/aplicação para `409` com o mesmo contrato de erro; a pré-validação da aplicação serve apenas para melhorar feedback.

### Dashboard Contract

```typescript
interface DashboardResponse {
  totals: {
    farms: number;
    hectares: string;
  };
  farmsByState: Array<{
    state: string;
    farms: number;
  }>;
  crops: Array<{
    crop: string;
    occurrences: number;
  }>;
  landUse: {
    agriculturalArea: string;
    vegetationArea: string;
  };
}
```

- `farms` usa `COUNT` sobre fazendas.
- `hectares` usa `SUM(totalArea)`.
- `farmsByState` conta fazendas agrupadas pelo estado armazenado.
- `crops` conta associações `HarvestCrop` agrupadas pela cultura canônica. Uma cultura em duas safras representa duas ocorrências. Essa métrica é uma decisão arquitetural documentada, pois o README não define se a distribuição deve contar ocorrências ou culturas distintas.
- `landUse` soma separadamente área agricultável e vegetação.
- Agregações nulas são convertidas em zero no contrato.
- As agregações são executadas por um único caso de uso em transação de leitura consistente. Permanecem consultas PostgreSQL com `COUNT`, `SUM` e `GROUP BY`, sem cache ou visões materializadas.
- O agrupamento por estado depende da consistência textual dos dados armazenados. Não haverá catálogo externo para reconciliar automaticamente formatos semanticamente equivalentes.

### API Decision Classification

| Decisão | Classificação | Justificativa |
| --- | --- | --- |
| CRUD de produtores | Requisito do README | Requisito de negócio literal |
| Operações de fazenda e safra | Decisão arquitetural derivada | Necessárias para gerenciar os recursos e relações exigidos, sem representar novos requisitos de negócio |
| Associação de cultura sem CRUD independente | Decisão arquitetural necessária | Atende culturas por safra sem ampliar funcionalidades |
| Exclusão do produtor remove explicitamente todo o agregado | Decisão arquitetural necessária | Torna executável o requisito de exclusão e impede órfãos; é destrutiva e deve ser documentada aos consumidores |
| Confirmação visual antes da exclusão | Decisão de UX, não integridade | Reduz erro humano, mas a integridade depende da transação e das constraints |
| Distribuição por cultura conta ocorrências em safras | Suposição documentada | O README solicita distribuição por cultura, mas não define a unidade de contagem |
| Estado é agrupado pelo texto normalizado armazenado | Suposição documentada | O README não define catálogo ou formato canônico |
| Endpoint único de dashboard | Decisão arquitetural necessária | Simplifica integração e fornece uma leitura coerente das métricas |
| Paginação apenas de produtores | Decisão arquitetural necessária | Mantém proporcionalidade; coleções filhas podem evoluir de forma compatível |
| `/health` verifica readiness com PostgreSQL | Decisão arquitetural necessária | Suporta Docker e avaliação local sem stack externa de monitoramento |

### OpenAPI Outline

```yaml
openapi: 3.0.3
info:
  title: Brain Agriculture v2 API
  version: 1.0.0
  description: API REST para produtores, fazendas, safras, culturas e dashboard.
servers:
  - url: /api/v1
paths:
  /health:
    get:
      operationId: getHealth
      responses:
        '200': { description: Aplicação pronta e PostgreSQL acessível }
        '503': { description: Aplicação não está pronta }
  /producers:
    post:
      operationId: createProducer
      requestBody: { required: true }
      responses:
        '201': { description: Produtor criado }
        '409': { description: Documento já cadastrado }
        '400': { description: CPF ou CNPJ inválido }
    get:
      operationId: listProducers
      parameters:
        - { in: query, name: page, schema: { type: integer, minimum: 1 } }
        - { in: query, name: pageSize, schema: { type: integer, minimum: 1 } }
      responses:
        '200': { description: Página de produtores }
  /producers/{producerId}:
    get: { operationId: getProducer, responses: { '200': { description: Produtor }, '404': { description: Não encontrado } } }
    patch: { operationId: updateProducer, responses: { '200': { description: Produtor atualizado }, '400': { description: Documento inválido }, '409': { description: Documento duplicado } } }
    delete: { operationId: deleteProducer, responses: { '204': { description: Agregado excluído }, '404': { description: Não encontrado } } }
  /producers/{producerId}/farms:
    post: { operationId: createFarm, responses: { '201': { description: Fazenda criada }, '400': { description: Áreas inválidas } } }
    get: { operationId: listProducerFarms, responses: { '200': { description: Fazendas do produtor } } }
  /farms/{farmId}:
    get: { operationId: getFarm, responses: { '200': { description: Fazenda }, '404': { description: Não encontrada } } }
    patch: { operationId: updateFarm, responses: { '200': { description: Fazenda atualizada }, '400': { description: Áreas inválidas } } }
    delete: { operationId: deleteFarm, responses: { '204': { description: Fazenda excluída } } }
  /farms/{farmId}/harvests:
    post: { operationId: createHarvest, responses: { '201': { description: Safra criada }, '409': { description: Safra duplicada na fazenda } } }
    get: { operationId: listFarmHarvests, responses: { '200': { description: Safras da fazenda } } }
  /harvests/{harvestId}:
    get: { operationId: getHarvest, responses: { '200': { description: Safra com culturas }, '404': { description: Não encontrada } } }
    patch: { operationId: updateHarvest, responses: { '200': { description: Safra atualizada }, '409': { description: Rótulo duplicado } } }
    delete: { operationId: deleteHarvest, responses: { '204': { description: Safra excluída } } }
  /harvests/{harvestId}/crops:
    post: { operationId: associateCrop, responses: { '201': { description: Cultura associada }, '409': { description: Associação duplicada } } }
    get: { operationId: listHarvestCrops, responses: { '200': { description: Culturas da safra } } }
  /harvests/{harvestId}/crops/{cropId}:
    delete: { operationId: disassociateCrop, responses: { '204': { description: Cultura desassociada } } }
  /dashboard:
    get: { operationId: getDashboard, responses: { '200': { description: Indicadores agregados } } }
components:
  schemas:
    DecimalString:
      type: string
      pattern: '^(0|[1-9][0-9]*)(\\.[0-9]+)?$'
      example: '1250.50'
    ApiErrorResponse:
      type: object
      required: [error]
      properties:
        error:
          type: object
          required: [code, message, timestamp, requestId]
          properties:
            code: { type: string }
            message: { type: string }
            details: { type: object, additionalProperties: true }
            timestamp: { type: string, format: date-time }
            requestId: { type: string }
```

O outline registra as decisões arquiteturais, mas não é o artefato OpenAPI executável final. A especificação completa deverá detalhar todos os schemas, parâmetros, respostas e exemplos junto da implementação e será validada posteriormente, sem alterar silenciosamente as decisões contratuais desta seção.

## Components

### Backend Components

#### Producer Module

**Responsibility:** criar, listar, consultar, editar e excluir agregados de produtores; validar e normalizar CPF/CNPJ; garantir unicidade documental.

**Key Interfaces:** controllers REST de produtores, casos de uso de produtor e acesso persistente a `Producer`.

**Dependencies:** infraestrutura Prisma; operação de exclusão agregada coordena repositórios transacionais de fazendas e safras sem inverter a direção das dependências.

**Technology Stack:** NestJS, validação de domínio TypeScript e Prisma/PostgreSQL.

#### Farm Module

**Responsibility:** gerenciar propriedades de um produtor e preservar a invariável de áreas em toda criação ou alteração.

**Key Interfaces:** rotas aninhadas de criação/listagem, rotas diretas de consulta/alteração/exclusão e serviço de domínio para áreas.

**Dependencies:** leitura mínima de produtor para validar o pai; infraestrutura Prisma.

**Technology Stack:** NestJS, objeto/serviço de domínio decimal e Prisma/PostgreSQL.

#### Harvest Module

**Responsibility:** gerenciar safras por fazenda, catálogo técnico de culturas e associações `HarvestCrop`.

**Key Interfaces:** rotas de safra e associação/desassociação de culturas.

**Dependencies:** leitura mínima de fazenda para validar o pai; infraestrutura Prisma.

**Technology Stack:** NestJS e transações/constraints Prisma/PostgreSQL.

`Crop` não se torna um módulo funcional nem ganha CRUD próprio. Seu repositório e normalização ficam internos ao Harvest Module porque só possuem utilidade através da associação com safras.

#### Dashboard Module

**Responsibility:** produzir a projeção somente leitura com totais e distribuições exigidos.

**Key Interfaces:** `GET /dashboard` e um query service/repository dedicado às agregações.

**Dependencies:** PostgreSQL via Prisma, com SQL tipado/raw apenas quando `COUNT`, `SUM` ou `GROUP BY` não forem expressos adequadamente pelo client.

**Technology Stack:** NestJS, Prisma e PostgreSQL.

O Dashboard Module consulta diretamente o modelo persistido e não encadeia serviços de Producer, Farm ou Harvest. Isso evita múltiplas viagens, carregamento de entidades e acoplamento com fluxos transacionais de escrita.

#### Platform Module

**Responsibility:** disponibilizar configuração validada, conexão Prisma, logger estruturado, correlação de requests, filtro uniforme de erros e readiness.

**Key Interfaces:** providers internos compartilhados e `GET /health`.

**Dependencies:** variáveis de ambiente, NestJS e PostgreSQL.

**Technology Stack:** NestJS Config, Prisma e logger JSON nativo do NestJS.

Esse módulo contém apenas preocupações transversais concretamente usadas; não é uma pasta genérica para utilitários sem dono.

### Frontend Components

#### Application Shell

**Responsibility:** bootstrap React, tema Emotion, roteamento, layout principal, navegação e boundaries globais de erro.

**Key Interfaces:** rotas para dashboard e gestão rural.

**Dependencies:** React Router, store Redux e componentes compartilhados.

**Technology Stack:** React, TypeScript, Vite e Emotion.

#### Producer Management Feature

**Responsibility:** listar, cadastrar, editar, detalhar e confirmar exclusão de produtores.

**Key Interfaces:** páginas, formulários, tabela/lista e operações RTK Query de produtores.

**Dependencies:** API client, componentes compartilhados e validação de formulário.

**Technology Stack:** React Hook Form, Zod, Redux Toolkit/RTK Query e Emotion.

#### Farm and Harvest Management Features

**Responsibility:** gerenciar fazendas do produtor, safras da fazenda e culturas da safra; exibir feedback da regra de áreas sem substituir a validação backend.

**Key Interfaces:** páginas/sections contextuais, formulários e operações RTK Query correspondentes.

**Dependencies:** Producer Management para contexto de navegação, API client e componentes compartilhados.

**Technology Stack:** React Hook Form, Zod, RTK Query e Emotion.

As dependências entre features são de navegação e composição de páginas, não importação direta de reducers ou detalhes internos.

#### Dashboard Feature

**Responsibility:** apresentar totais, três gráficos de pizza e estados loading, error e empty.

**Key Interfaces:** página de dashboard, cards de métricas e adaptadores de dados para gráficos.

**Dependencies:** uma query RTK Query e componentes compartilhados de visualização.

**Technology Stack:** React, RTK Query, Recharts e Emotion.

#### API Client

**Responsibility:** centralizar base URL, headers, correlação, parsing de erros e endpoints tipados.

**Key Interfaces:** uma API slice RTK Query para a única base URL.

**Dependencies:** contrato OpenAPI e configuração pública do frontend.

**Technology Stack:** Redux Toolkit/RTK Query. Componentes e páginas não executam `fetch` diretamente.

#### Shared UI

**Responsibility:** fornecer primitives e composições reutilizadas, como `Button`, `Input`, `Field`, `Card`, `Dialog`, `Spinner`, `ErrorMessage` e `EmptyState`.

**Key Interfaces:** props React tipadas e tema.

**Dependencies:** Emotion e tokens visuais.

**Technology Stack:** React e Emotion, aplicando Atomic Design apenas onde o reuso justificar a separação.

### Component Diagram

```mermaid
flowchart LR
    subgraph Web[React SPA]
        Shell[Application Shell]
        ProducersUI[Producer Feature]
        FarmsUI[Farm / Harvest Features]
        DashboardUI[Dashboard Feature]
        SharedUI[Shared UI]
        ApiClient[RTK Query API Client]
        Shell --> ProducersUI
        Shell --> FarmsUI
        Shell --> DashboardUI
        ProducersUI --> SharedUI
        FarmsUI --> SharedUI
        DashboardUI --> SharedUI
        ProducersUI --> ApiClient
        FarmsUI --> ApiClient
        DashboardUI --> ApiClient
    end

    subgraph Api[NestJS Modular Monolith]
        Http[Controllers + Error Boundary]
        Producer[Producer Module]
        Farm[Farm Module]
        Harvest[Harvest Module]
        Dashboard[Dashboard Module]
        Platform[Platform Module]
        Http --> Producer
        Http --> Farm
        Http --> Harvest
        Http --> Dashboard
        Producer --> Platform
        Farm --> Platform
        Harvest --> Platform
        Dashboard --> Platform
    end

    ApiClient -->|REST / JSON| Http
    Platform --> Db[(PostgreSQL)]
```

### Dependency Rules

- Controllers dependem de casos de uso; casos de uso não conhecem objetos HTTP.
- Regras de documento, áreas e normalização não dependem de NestJS, Prisma ou React.
- Repositórios convertem modelos persistidos em dados do domínio/aplicação; modelos Prisma não escapam para controllers ou frontend.
- Módulos transacionais consultam apenas a capacidade mínima de outro módulo necessária para validar relações.
- O dashboard possui caminho de leitura próprio e não reutiliza casos de uso de escrita.
- Frontend depende do contrato público da API, nunca do schema Prisma ou das entidades internas do backend.

## External APIs

A **API NestJS e a persistência** não dependem de serviços externos: validação de CPF/CNPJ é local; dashboard e CRUD usam apenas PostgreSQL.

O **frontend** pode chamar a API pública do IBGE Localidades (`servicodados.ibge.gov.br`) apenas para **sugerir municípios** após a escolha da UF. Essa chamada:

- não faz parte do contrato OpenAPI do produto;
- não é requisito de domínio do README;
- tem cache em memória por UF e fallback para digitação manual se a rede falhar.

Detalhes: [`docs/architecture/decisions/001-brazilian-geo-ux.md`](architecture/decisions/001-brazilian-geo-ux.md).

## Core Workflows

Todos os fluxos são síncronos. Controllers traduzem HTTP para comandos/queries da aplicação, e o filtro global converte erros conhecidos no contrato uniforme da API.

### Create or Update Producer

```mermaid
sequenceDiagram
    actor User as Usuário
    participant Web as React Form
    participant API as Producer Controller
    participant UseCase as Producer Use Case
    participant Domain as Document Validator
    participant Repo as Producer Repository
    participant DB as PostgreSQL

    User->>Web: Envia nome e CPF/CNPJ
    Web->>API: POST/PATCH JSON
    API->>API: Valida forma do DTO
    API->>UseCase: Executa comando
    UseCase->>Domain: Normaliza formato permitido e valida algoritmo
    alt Documento inválido
        Domain-->>UseCase: INVALID_DOCUMENT
        UseCase-->>API: Erro de domínio
        API-->>Web: 400 ApiErrorResponse
    else Documento válido
        UseCase->>Repo: Persiste produtor
        Repo->>DB: INSERT/UPDATE
        alt Constraint UNIQUE violada
            DB-->>Repo: Conflito de unicidade
            Repo-->>API: DOCUMENT_ALREADY_EXISTS
            API-->>Web: 409 ApiErrorResponse
        else Sucesso
            DB-->>Repo: Registro persistido
            Repo-->>UseCase: Producer
            UseCase-->>API: Resultado
            API-->>Web: 201/200 ProducerResponse
        end
    end
```

### Create or Update Farm

```mermaid
sequenceDiagram
    actor User as Usuário
    participant Web as Farm Form
    participant API as Farm Controller
    participant UseCase as Farm Use Case
    participant Domain as Farm Area Rule
    participant Repo as Farm Repository
    participant DB as PostgreSQL

    User->>Web: Informa dados e áreas
    Web->>API: POST/PATCH JSON decimal
    API->>UseCase: DTO validado estruturalmente
    UseCase->>Repo: Obtém estado atual quando PATCH
    Repo->>DB: SELECT necessário
    UseCase->>Domain: Valida estado final completo
    alt Área negativa, inválida ou soma excede total
        Domain-->>API: INVALID_FARM_AREAS
        API-->>Web: 400 ApiErrorResponse
    else Invariante válida
        UseCase->>Repo: INSERT/UPDATE
        Repo->>DB: Persiste com CHECK de segurança
        DB-->>Repo: Fazenda persistida
        Repo-->>API: FarmResponse
        API-->>Web: 201/200 FarmResponse
    end
```

### Associate Crop with Harvest

```mermaid
sequenceDiagram
    actor User as Usuário
    participant Web as Harvest UI
    participant API as Harvest Controller
    participant UseCase as Associate Crop Use Case
    participant Repo as Harvest Repository
    participant DB as PostgreSQL

    User->>Web: Adiciona nome da cultura
    Web->>API: POST /harvests/{id}/crops
    API->>UseCase: Nome validado
    UseCase->>UseCase: Produz chave conservadora
    UseCase->>Repo: Cria/reutiliza Crop e associa em transação
    Repo->>DB: UPSERT Crop + INSERT HarvestCrop
    alt UNIQUE(harvest_id, crop_id) violada
        DB-->>Repo: Conflito
        Repo-->>API: HARVEST_CROP_ALREADY_EXISTS
        API-->>Web: 409 ApiErrorResponse
    else Sucesso
        DB-->>Repo: Associação persistida
        Repo-->>API: CropResponse
        API-->>Web: 201 CropResponse
    end
```

### Load Dashboard

```mermaid
sequenceDiagram
    actor User as Usuário
    participant Web as Dashboard Page
    participant Client as RTK Query
    participant API as Dashboard Controller
    participant Query as Dashboard Query Service
    participant DB as PostgreSQL

    User->>Web: Acessa dashboard
    Web->>Client: Solicita indicadores
    Client->>API: GET /dashboard
    API->>Query: Executa consulta consolidada
    Query->>DB: COUNT, SUM e GROUP BY em leitura consistente
    DB-->>Query: Agregações
    Query->>Query: Converte NULL em zero
    Query-->>API: DashboardResponse
    API-->>Client: 200 JSON
    alt Base vazia
        Client-->>Web: Zeros e coleções vazias
        Web-->>User: Empty state sem erro
    else Há dados
        Client-->>Web: Indicadores
        Web-->>User: Cards e gráficos
    end
```

### Delete Producer Aggregate

```mermaid
sequenceDiagram
    actor User as Usuário
    participant Web as Producer UI
    participant API as Producer Controller
    participant UseCase as Delete Producer Use Case
    participant DB as PostgreSQL

    User->>Web: Confirma exclusão destrutiva
    Web->>API: DELETE /producers/{id}
    API->>UseCase: Exclui agregado
    UseCase->>DB: Inicia transação
    UseCase->>DB: Remove associações, safras e fazendas
    UseCase->>DB: Remove produtor
    alt Qualquer operação falha
        DB-->>UseCase: Erro
        UseCase->>DB: ROLLBACK
        API-->>Web: ApiErrorResponse
    else Sucesso
        UseCase->>DB: COMMIT
        API-->>Web: 204 No Content
    end
```

O diálogo de confirmação reduz erro humano, mas não é controle de integridade. A atomicidade da transação e as foreign keys restritivas são os mecanismos que impedem estado parcial ou órfão.

## Database Schema

O modelo relacional usa PostgreSQL e nomes `snake_case`. O DDL abaixo é uma especificação arquitetural, não uma migration pronta. O Data Engineer deverá validar o mapeamento final para Prisma, especialmente a preservação de `NUMERIC` sem transformar uma limitação técnica em limite de negócio.

### Relational Model

| Tabela | Responsabilidade | Chave |
| --- | --- | --- |
| `producers` | Identidade e nome do produtor | `id` UUID |
| `farms` | Propriedades e áreas do produtor | `id` UUID, `producer_id` FK |
| `harvests` | Safras contextualizadas por fazenda | `id` UUID, `farm_id` FK |
| `crops` | Vocabulário reutilizável de culturas | `id` UUID |
| `harvest_crops` | Associação muitos-para-muitos safra–cultura | PK composta (`harvest_id`, `crop_id`) |

### Conceptual PostgreSQL DDL

```sql
CREATE TABLE producers (
  id UUID PRIMARY KEY,
  document VARCHAR(14) NOT NULL,
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL,
  CONSTRAINT producers_document_unique UNIQUE (document),
  CONSTRAINT producers_document_digits_check
    CHECK (document ~ '^[0-9]+$' AND char_length(document) IN (11, 14)),
  CONSTRAINT producers_name_not_blank_check
    CHECK (btrim(name) <> '')
);

CREATE TABLE farms (
  id UUID PRIMARY KEY,
  producer_id UUID NOT NULL,
  name TEXT NOT NULL,
  city TEXT NOT NULL,
  state TEXT NOT NULL,
  total_area NUMERIC NOT NULL,
  agricultural_area NUMERIC NOT NULL,
  vegetation_area NUMERIC NOT NULL,
  created_at TIMESTAMPTZ NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL,
  CONSTRAINT farms_producer_fk
    FOREIGN KEY (producer_id) REFERENCES producers(id) ON DELETE RESTRICT,
  CONSTRAINT farms_name_not_blank_check CHECK (btrim(name) <> ''),
  CONSTRAINT farms_city_not_blank_check CHECK (btrim(city) <> ''),
  CONSTRAINT farms_state_not_blank_check CHECK (btrim(state) <> ''),
  CONSTRAINT farms_areas_non_negative_check
    CHECK (total_area >= 0 AND agricultural_area >= 0 AND vegetation_area >= 0),
  CONSTRAINT farms_area_allocation_check
    CHECK (agricultural_area + vegetation_area <= total_area)
);

CREATE TABLE harvests (
  id UUID PRIMARY KEY,
  farm_id UUID NOT NULL,
  label TEXT NOT NULL,
  label_key TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL,
  CONSTRAINT harvests_farm_fk
    FOREIGN KEY (farm_id) REFERENCES farms(id) ON DELETE RESTRICT,
  CONSTRAINT harvests_label_not_blank_check CHECK (btrim(label) <> ''),
  CONSTRAINT harvests_label_key_not_blank_check CHECK (btrim(label_key) <> ''),
  CONSTRAINT harvests_farm_label_key_unique UNIQUE (farm_id, label_key)
);

CREATE TABLE crops (
  id UUID PRIMARY KEY,
  name TEXT NOT NULL,
  normalized_name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL,
  CONSTRAINT crops_name_not_blank_check CHECK (btrim(name) <> ''),
  CONSTRAINT crops_normalized_name_not_blank_check CHECK (btrim(normalized_name) <> ''),
  CONSTRAINT crops_normalized_name_unique UNIQUE (normalized_name)
);

CREATE TABLE harvest_crops (
  harvest_id UUID NOT NULL,
  crop_id UUID NOT NULL,
  created_at TIMESTAMPTZ NOT NULL,
  CONSTRAINT harvest_crops_pk PRIMARY KEY (harvest_id, crop_id),
  CONSTRAINT harvest_crops_harvest_fk
    FOREIGN KEY (harvest_id) REFERENCES harvests(id) ON DELETE RESTRICT,
  CONSTRAINT harvest_crops_crop_fk
    FOREIGN KEY (crop_id) REFERENCES crops(id) ON DELETE RESTRICT
);

CREATE INDEX farms_producer_id_idx ON farms(producer_id);
CREATE INDEX harvest_crops_crop_id_idx ON harvest_crops(crop_id);
```

### Constraints and Indexes

- `producers.document` é globalmente único e contém 11 ou 14 dígitos. O algoritmo de CPF/CNPJ permanece na aplicação; o banco protege apenas formato e unicidade.
- `harvests(farm_id, label_key)` impede a mesma safra normalizada duas vezes dentro de uma fazenda. O índice único também atende listagem por `farm_id`, portanto não é criado índice redundante separado.
- `crops.normalized_name` evita duplicação canônica de cultura, inclusive sob concorrência.
- `label_key` e `normalized_name` rejeitam valores vazios após trim. A aplicação permanece responsável pela normalização Unicode e semântica; o banco não replica essa lógica com funções customizadas.
- A PK de `harvest_crops` impede associação repetida na mesma safra. O índice invertido por `crop_id` auxilia joins e agregações do dashboard.
- `farms.producer_id` recebe índice por suportar navegação e exclusão do agregado.
- Não são criados índices para `state` ou áreas: o dashboard agrega o conjunto total, e índices simples não evitariam a varredura necessária. Essa decisão deve ser reavaliada somente com plano de execução e volume real.
- Não são definidos limites máximos arbitrários para nomes, documentos além do formato, ou hectares.

### Numeric and Timestamp Strategy

- Áreas usam `NUMERIC` sem precision/scale declaradas no PostgreSQL, preservando decimal exato sem instituir máximo de hectares não solicitado.
- Prisma deve representar os campos com seu tipo decimal, nunca `number`. Operações de soma e comparação usam decimal exato no domínio.
- A aplicação rejeita valores inválidos e não finitos antes da persistência. Não será adicionada constraint específica complexa para `NaN`/infinidades se o caminho Prisma/Decimal selecionado já impedir esses valores.
- `created_at` e `updated_at` usam `TIMESTAMPTZ` e são serializados em ISO 8601 UTC.
- IDs UUID são gerados pela aplicação/Prisma. Não é necessária extensão PostgreSQL apenas para geração de chaves.
- `updated_at` é atualizado pela aplicação/Prisma; não serão adicionados triggers somente para timestamps.

### Foreign Keys and Deletion

Todas as foreign keys usam `RESTRICT`/`NO ACTION`. Isso bloqueia exclusões diretas que produziriam órfãos. Casos de uso destrutivos removem descendentes e limpam o catálogo em uma única transação:

1. identificam as culturas potencialmente órfãs e adquirem lock pontual em suas linhas;
2. removem as associações `harvest_crops` relevantes;
3. removem `harvests`, `farms` e `producers` conforme o agregado solicitado;
4. removem somente `crops` candidatas que continuem sem qualquer associação;
5. efetuam commit ou rollback integral.

O caso de uso de associação também participa do locking da linha canônica de `Crop` antes de criar `HarvestCrop`. Em conjunto com as constraints únicas, isso serializa apenas a cultura concorrida e evita remover uma cultura enquanto outra safra a associa. Não há lock global, fila ou processo de limpeza. Não há soft delete, auditoria histórica ou cascades automáticas no escopo.

### Prisma Migration Gate

Antes de implementar o schema, o Data Engineer deve validar obrigatoriamente em uma prova mínima local:

- como Prisma 7 mapeia `NUMERIC` sem precision/scale no PostgreSQL e se preserva a ausência de um limite de negócio artificial;
- se o tipo Decimal rejeita ou permite valores não finitos no caminho de entrada escolhido;
- como adicionar e preservar as constraints `CHECK` nas migrations;
- se alterações futuras geradas pelo Prisma mantêm as constraints SQL customizadas;
- se a estratégia transacional e o lock pontual de `Crop` funcionam com o nível de isolamento padrão selecionado.

Caso `CHECK` e `NUMERIC` exijam SQL customizado, esse SQL deve fazer parte da migration versionada e testada. Este gate não autoriza criar migrations nesta etapa.

### Entity Relationship Diagram

```mermaid
erDiagram
    PRODUCERS ||--o{ FARMS : owns
    FARMS ||--o{ HARVESTS : has
    HARVESTS ||--o{ HARVEST_CROPS : includes
    CROPS ||--o{ HARVEST_CROPS : classified_as

    PRODUCERS {
        uuid id PK
        varchar document UK
        text name
        timestamptz created_at
        timestamptz updated_at
    }
    FARMS {
        uuid id PK
        uuid producer_id FK
        text name
        text city
        text state
        numeric total_area
        numeric agricultural_area
        numeric vegetation_area
        timestamptz created_at
        timestamptz updated_at
    }
    HARVESTS {
        uuid id PK
        uuid farm_id FK
        text label
        text label_key UK
        timestamptz created_at
        timestamptz updated_at
    }
    CROPS {
        uuid id PK
        text name
        text normalized_name UK
        timestamptz created_at
        timestamptz updated_at
    }
    HARVEST_CROPS {
        uuid harvest_id PK,FK
        uuid crop_id PK,FK
        timestamptz created_at
    }
```

### Data-Layer Decision Classification

| Decisão | Classificação | Rastreabilidade |
| --- | --- | --- |
| Relação Producer 1:N Farm | Requisito do README | FR-007 |
| Relação Farm 1:N Harvest | Decisão arquitetural necessária | FR-015 e contexto de culturas por safra |
| Relação Harvest N:N Crop | Decisão arquitetural necessária | FR-016, FR-017 e mesma cultura em safras diferentes |
| Constraint da soma de áreas | Requisito do README | FR-014, BR-004 a BR-006 |
| Áreas não negativas e decimais exatas | Decisão arquitetural necessária | AC-012 e DEC-006/DEC-007 |
| Documento normalizado único | Decisão arquitetural necessária | DEC-001 a DEC-003 |
| Exclusão explícita em transação | Decisão arquitetural necessária | DEC-011 |
| Cultura aberta criada sob demanda | Suposição documentada | DEC-010 |
| Estado textual sem catálogo | Suposição documentada | DEC-004 e DEC-005 |

## Frontend Architecture

O frontend será uma SPA React orientada por features. O shell fornece roteamento, tema e infraestrutura de estado; cada feature reúne página, componentes específicos, schemas de formulário e integração com a API. Componentes visuais compartilhados seguem Atomic Design de forma pragmática, sem decompor elementos usados uma única vez.

### Frontend Organization

```text
apps/web/src/
├── app/
│   ├── App.tsx
│   ├── router.tsx
│   ├── store.ts
│   └── providers.tsx
├── pages/
│   ├── DashboardPage.tsx
│   ├── ProducerListPage.tsx
│   ├── ProducerFormPage.tsx
│   ├── ProducerDetailPage.tsx
│   ├── FarmFormPage.tsx
│   └── FarmDetailPage.tsx
├── features/
│   ├── producers/
│   ├── farms/
│   ├── harvests/
│   └── dashboard/
├── components/
│   ├── atoms/
│   ├── molecules/
│   ├── organisms/
│   └── templates/
├── services/
│   ├── api.ts
│   ├── error-mapper.ts
│   └── types.ts
├── styles/
│   ├── theme.ts
│   └── global-styles.tsx
├── test/
│   ├── render.tsx
│   └── server.ts
└── main.tsx
```

`pages` compõe jornadas e features; `features` contém comportamento específico; `components` contém somente UI reutilizável. Não haverá pasta `utils` genérica sem responsabilidade definida.

### Component Architecture

| Nível | Exemplos | Regra de uso |
| --- | --- | --- |
| Atoms | `Button`, `Input`, `Select`, `Spinner`, `Text` | Primitive visual reutilizada com semântica acessível |
| Molecules | `FormField`, `MetricCard`, `ErrorMessage`, `EmptyState` | Combinação pequena com propósito recorrente |
| Organisms | `ProducerTable`, `ProducerForm`, `FarmForm`, `HarvestList`, `CropEditor`, `PieChartPanel`, `ConfirmDialog` | Bloco funcional reutilizado ou complexo o suficiente para teste isolado |
| Templates | `AppLayout`, `ResourceListLayout`, `ResourceFormLayout` | Estrutura de página sem regra de domínio |
| Pages | dashboard, lista/detalhe/formulários | Coordena rota, queries, mutations e composição |

Componentes específicos de uma única feature permanecem junto da feature, mesmo quando internamente compostos. Atomic Design não determina a estrutura completa do produto.

### State Management Architecture

O store Redux contém inicialmente apenas a API slice RTK Query. Slices adicionais só serão criados para estado realmente compartilhado entre rotas; não haverá duplicação dos dados remotos em reducers manuais.

```typescript
interface RootState {
  brainAgricultureApi: ApiCacheState;
}
```

Padrões de estado:

- **Server state:** RTK Query gerencia dados, loading, erro, cache e invalidação.
- **Form state:** React Hook Form mantém valores, touched, dirty e erros locais.
- **Route state:** identificadores e navegação permanecem no React Router.
- **Presentation state:** abertura de diálogo, abas e filtros locais permanecem no componente quando não atravessam rotas.
- **Derived state:** totais visuais e opções derivam de query/form; não são copiados para Redux.

Tags de cache seguem os recursos `Producer`, `Farm`, `Harvest` e `Dashboard`. Mutações invalidam apenas dados afetados; qualquer operação que altere fazendas ou associações de culturas invalida `Dashboard`. A exclusão de produtor também invalida o dashboard porque pode remover fazendas e culturas descendentes.

### Routing Architecture

```text
/                                  DashboardPage
/producers                         ProducerListPage
/producers/new                     ProducerFormPage
/producers/:producerId             ProducerDetailPage
/producers/:producerId/edit        ProducerFormPage
/producers/:producerId/farms/new   FarmFormPage
/farms/:farmId                     FarmDetailPage
/farms/:farmId/edit                FarmFormPage
/farms/:farmId/harvests/new        Harvest form contextual
/harvests/:harvestId/edit          Harvest form contextual
*                                  NotFoundPage
```

`ProducerDetailPage` apresenta as fazendas do produtor. `FarmDetailPage` apresenta áreas, safras e culturas, evitando criar páginas independentes para um catálogo de culturas. Não existem rotas protegidas porque autenticação está fora do escopo.

### Forms and Validation

- Schemas Zod validam campos obrigatórios, formatos conhecidos de documento e strings decimais não negativas para feedback imediato.
- A validação frontend replica apenas regras determinísticas necessárias à experiência; o backend continua autoritativo.
- O frontend preserva áreas como strings e valida formato/não negatividade. A soma de domínio permanece autoritativa no backend; não será replicada apenas para justificar uma biblioteca decimal.
- Em edição parcial de fazenda, o formulário envia o estado final dos campos de área ou garante que a API valide a combinação com valores persistidos.
- Erros `details` associados a campos são mapeados para o formulário; conflitos ou erros gerais aparecem em mensagem contextual.
- Após mutation bem-sucedida, a UI invalida queries relevantes, informa sucesso e navega para o detalhe/listagem apropriado.
- O diálogo de exclusão informa explicitamente a remoção dos dados descendentes, sem assumir função de integridade.

### API Client

Uma única API slice RTK Query usa `fetchBaseQuery`, base URL obtida de configuração validada e header `x-request-id` quando já houver correlação iniciada no cliente. A resposta de erro uniforme é convertida para um tipo frontend único. Nenhum componente executa `fetch` diretamente.

Tipos públicos refletem a OpenAPI, mas não importam entidades backend ou modelos Prisma. Geração automática poderá ser adotada somente se o custo de manter tipos manuais demonstrar divergência durante a implementação; não é requisito inicial.

### Loading, Error and Empty States

- **Initial loading:** skeleton ou spinner no conteúdo da página, preservando layout e navegação.
- **Background fetching:** mantém dados existentes e apresenta indicador não bloqueante.
- **Validation error:** mensagem próxima ao campo e resumo somente quando necessário.
- **API error:** mensagem contextual com ação de tentar novamente quando segura.
- **Not found:** estado dedicado com retorno ao recurso pai/listagem.
- **Empty collection:** explica que ainda não existem produtores, fazendas, safras ou culturas e oferece somente a ação aplicável.
- **Empty dashboard:** cards com zero e painéis de gráfico em estado vazio; não renderiza fatias artificiais.

### Dashboard Presentation

A página executa uma única query e adapta o `DashboardResponse` para três gráficos de pizza. Cards exibem total de fazendas e hectares. Os gráficos representam quantidade de fazendas por estado, ocorrências por cultura e hectares por uso do solo. Valores decimais são formatados apenas para exibição; o payload original permanece string.

Recharts recebe dados já adaptados e não conhece o contrato HTTP. Cada gráfico possui título, legenda e representação textual dos valores, evitando que a informação dependa exclusivamente de cor. Escolhas visuais detalhadas permanecem responsabilidade do UX Design Expert.

### CSS-in-JS

Emotion fornece `ThemeProvider`, estilos globais mínimos e componentes estilizados. Tokens de cor, espaçamento, tipografia e breakpoint ficam centralizados no tema. Estilos específicos permanecem próximos do componente; variantes são props tipadas em vez de classes globais improvisadas.

Não será criada uma biblioteca de design system separada. O objetivo é consistência suficiente para o teste, com semântica HTML, labels e navegação por teclado preservadas nos componentes básicos.

## Backend Architecture

O backend é um servidor NestJS tradicional e stateless. Cada módulo de negócio contém suas três fronteiras — HTTP, aplicação/domínio e persistência — para que a organização por feature seja mais visível que uma separação global por tipo técnico.

### Service Organization

```text
apps/api/src/
├── main.ts
├── app.module.ts
├── platform/
│   ├── config/
│   ├── database/
│   │   ├── prisma.module.ts
│   │   └── prisma.service.ts
│   ├── errors/
│   ├── health/
│   └── logging/
├── producers/
│   ├── domain/
│   │   ├── producer.ts
│   │   ├── rural-document.ts
│   │   └── producer.errors.ts
│   ├── application/
│   │   ├── producer.service.ts
│   │   └── producer.repository.ts
│   ├── infrastructure/
│   │   ├── http/
│   │   │   ├── producer.controller.ts
│   │   │   └── dto/
│   │   └── persistence/
│   │       └── prisma-producer.repository.ts
│   └── producer.module.ts
├── farms/
│   ├── domain/
│   ├── application/
│   ├── infrastructure/
│   └── farm.module.ts
├── harvests/
│   ├── domain/
│   ├── application/
│   ├── infrastructure/
│   └── harvest.module.ts
└── dashboard/
    ├── application/
    ├── infrastructure/
    └── dashboard.module.ts
```

Os nomes de pastas representam fronteiras, não exigem uma classe para cada operação. Cada módulo começa com um application service coeso; um caso de uso ganha classe própria somente quando sua transação, complexidade ou dependências tornarem essa extração mais clara.

### Responsibilities by Layer

#### HTTP

- Controllers definem rotas, status codes, parâmetros e decorators Swagger.
- DTOs validam estrutura, tipos e formato superficial.
- Controllers não acessam Prisma, não calculam áreas e não validam algoritmos de documentos.
- Mapeadores transformam resultados da aplicação em response DTOs sem expor Decimal, entidades ou erros internos.

#### Application and Domain

- Application services coordenam operações, relações, transações e chamadas aos repositories.
- Objetos/funções de domínio validam CPF/CNPJ, normalização, decimal e invariável de áreas sem importar NestJS ou Prisma.
- Erros de domínio possuem códigos estáveis e não conhecem status HTTP.
- Atualizações de fazenda validam o estado final completo, combinando dados persistidos e campos alterados.
- Exclusões agregadas e associação de culturas delimitam transações explícitas.

#### Persistence

- Repositories encapsulam queries Prisma, conversões entre representação persistente e domínio, e tradução de erros conhecidos de banco. O domínio não depende de `Prisma.Decimal`.
- Interfaces/ports são criadas apenas nas fronteiras usadas por application services quando permitem substituir Prisma em testes ou concentrar uma consulta relevante.
- CRUD trivial não recebe múltiplas abstrações de DAO, gateway e mapper para a mesma operação.
- Transações que atravessam tabelas são implementadas por uma operação de repository orientada ao caso de uso, evitando propagar `Prisma.TransactionClient` ao domínio.
- A exclusão completa de produtor pertence ao port específico `ProducerAggregateDeletionRepository`, implementado na infraestrutura do módulo de produtores. Ele encapsula exclusivamente a transação de remoção de descendentes e culturas órfãs; não é um repository genérico reutilizado por operações sem relação.
- Dashboard usa um query repository dedicado, sem reconstruir entidades de escrita.

### Modules and Dependencies

- `ProducerModule` expõe capacidade mínima de leitura de produtor para `FarmModule`.
- `FarmModule` expõe capacidade mínima de leitura de fazenda para `HarvestModule`.
- `HarvestModule` mantém `Crop` e `HarvestCrop` internos.
- `DashboardModule` depende somente de seu query repository e Prisma.
- `PlatformModule` fornece infraestrutura transversal e não importa módulos de negócio.
- Dependências seguem uma direção; módulos filhos não são importados pelos pais apenas para executar exclusão. A exclusão agregada usa uma operação persistente transacional desenhada para esse fim.

### DTO and Input Validation

Um `ValidationPipe` global usa whitelist, rejeição de propriedades desconhecidas e transformação explícita. DTOs mantêm valores de área como strings e não convertem automaticamente texto inválido em número. CPF/CNPJ aceita apenas dígitos ou máscaras completas conhecidas.

Fluxo de validação:

1. DTO rejeita shape, tipo, campo desconhecido e formato superficial com `400`.
2. Application/domain normaliza e valida CPF/CNPJ, decimais e invariantes, também resultando em `400` por contrato.
3. PostgreSQL reforça unicidade, FKs e checks; conflitos são traduzidos para `409` ou erro interno conforme a constraint.
4. O frontend pode antecipar feedback, mas não altera nenhuma dessas garantias.

### Error Handling

Um exception filter global converte erros conhecidos no `ApiErrorResponse`. Erros inesperados recebem `INTERNAL_ERROR`, mensagem segura e `500`, preservando stack apenas no log. Um interceptor/middleware garante `requestId` desde a entrada e o devolve no header e no corpo de erro.

O mapeamento é centralizado:

- erro de DTO/domínio → `400`;
- entidade ausente → `404`;
- unique/FK state conflict conhecido → `409`;
- readiness indisponível → `503`;
- erro não classificado → `500`.

Não haverá `try/catch` repetitivo em controllers nem exposição direta de códigos Prisma.

### Prisma and PostgreSQL Integration

Um `PrismaModule` fornece uma única instância gerenciada de client por processo, conectada e encerrada pelo ciclo de vida NestJS. Repositories selecionam somente campos necessários e evitam incluir árvores completas por conveniência. Operações multi-tabela usam transações Prisma com locking SQL pontual quando necessário para culturas concorrentes.

Consultas de dashboard priorizam APIs de agregação Prisma. SQL raw é permitido somente quando Prisma não expressar adequadamente uma necessidade concreta, como agregação, locking pontual ou SQL customizado de migration. Deve ser parametrizado, permanecer no repository/migration apropriado e receber teste de integração. Quando Prisma resolver a operação de forma simples, SQL raw não será usado.

A representação decimal concreta do backend permanece um gate do Data Engineer. Ela deve aceitar as strings decimais do contrato, operar com precisão exata e converter para PostgreSQL/Prisma sem fazer o domínio depender do ORM. Uma biblioteca adicional só será adotada se essa validação demonstrar necessidade, com decisão pequena e documentada.

### Migrations

- Desenvolvimento gera migrations nomeadas e revisáveis com Prisma Migrate.
- Execução local usa `npm run prisma:migrate:deploy` (Prisma `migrate deploy`), nunca `migrate dev` em startup de produção.
- Migrations são aplicadas explicitamente pelos scripts npm após o PostgreSQL do Compose estar saudável; não há serviço one-shot de migration no Compose.
- Migrations com `CHECK` ou `NUMERIC` customizado incluem SQL versionado e são verificadas pelo gate do Data Engineer.
- Não existe seed demonstrativo obrigatório no repositório. Fixtures de teste vivem nas suítes automatizadas; o avaliador popula dados pela UI ou pela API (ou pelo smoke fullstack opcional).

### Swagger and OpenAPI

Swagger UI fica disponível em `/docs` no ambiente local e o JSON OpenAPI em `/openapi.json`. DTOs de entrada e saída recebem schemas explícitos; rotas documentam parâmetros, exemplos, status de sucesso e o erro uniforme. `operationId` permanece estável para facilitar consumo e eventual geração de cliente.

Um comando de projeto exporta a especificação para arquivo versionável e permite validá-la sem iniciar manualmente a interface. Swagger reflete o contrato aprovado; decorators não substituem revisão arquitetural do documento gerado.

### Structured Logging

O logger NestJS em modo JSON escreve em stdout/stderr. Cada request concluído registra `requestId`, método, rota parametrizada, status e duração. Erros conhecidos registram código e contexto mínimo; erros inesperados incluem stack no backend.

Não são registrados corpos completos, connection strings ou CPF/CNPJ integral. Redaction é configurada centralmente no pipeline de logging/serialização para campos sensíveis conhecidos e não depende de mascaramento manual em cada chamada. Quando um documento for necessário para correlação de diagnóstico, somente tipo e final já redigido centralmente poderão aparecer. Health checks bem-sucedidos podem usar nível reduzido para evitar ruído.

### Environment Configuration

Configuração é lida uma vez no bootstrap, validada e disponibilizada por objeto tipado. A aplicação falha cedo se uma variável obrigatória estiver ausente ou inválida.

| Variável | Uso | Sensibilidade |
| --- | --- | --- |
| `NODE_ENV` | Comportamento do ambiente | Não sensível |
| `PORT` | Porta HTTP da API | Não sensível |
| `DATABASE_URL` | Conexão PostgreSQL | Sensível |
| `CORS_ORIGIN` | Origem permitida do frontend | Não sensível |
| `LOG_LEVEL` | Nível mínimo de log | Não sensível |

Código de negócio e controllers não acessam `process.env` diretamente. `.env.example` documenta nomes e valores locais não secretos; arquivos reais de ambiente não são versionados.

### Bootstrap Compatibility Gate

Antes da primeira implementação funcional, a fundação deve comprovar em configuração mínima que Node.js 24, NestJS 12, Prisma 7, Jest 30 e TypeScript 5.9 funcionam sob a mesma estratégia de módulos. O gate exige apenas instalar, gerar o client Prisma, executar typecheck, subir o bootstrap NestJS e rodar um teste Jest mínimo.

A estratégia ESM/CommonJS será a opção mais simples produzida e suportada pela combinação escolhida. Não serão adicionados loaders, transpilers paralelos ou configurações distintas por pacote sem falha concreta que os justifique.

### Backend Test Boundaries

A seção de testes detalhará a pirâmide completa. Para esta arquitetura, ficam desde já estabelecidas as fronteiras: regras de domínio recebem testes unitários; application services são testados quando coordenarem comportamento relevante; repositories e SQL raw são validados contra PostgreSQL real; o contrato HTTP é exercitado com Supertest; e o frontend usa Jest com React Testing Library. Testes priorizam comportamento observável e regras de negócio, não chamadas internas ou estrutura privada.

## Unified Project Structure

```text
agro-brain/
├── .aios-core/                         # Framework e workflows AIOS existentes
├── .codex/                             # Configuração local dos agentes
├── .github/
│   └── workflows/                      # Quality gates, somente quando adotados
├── apps/
│   ├── api/
│   │   ├── prisma/
│   │   │   ├── schema.prisma
│   │   │   └── migrations/
│   │   ├── src/
│   │   │   ├── platform/
│   │   │   ├── producers/
│   │   │   ├── farms/
│   │   │   ├── harvests/
│   │   │   ├── dashboard/
│   │   │   ├── app.module.ts
│   │   │   └── main.ts
│   │   ├── test/
│   │   ├── nest-cli.json
│   │   ├── tsconfig.json
│   │   └── package.json
│   └── web/
│       ├── src/
│       │   ├── app/
│       │   ├── pages/
│       │   ├── features/
│       │   ├── components/
│       │   ├── services/
│       │   ├── styles/
│       │   ├── test/
│       │   └── main.tsx
│       ├── vite.config.ts
│       ├── tsconfig.json
│       └── package.json
├── docs/
│   ├── architecture.md
│   ├── brief.md
│   ├── prd.md
│   ├── requirements/
│   ├── planning/
│   ├── stories/                        # Criadas posteriormente por SM/PO
│   └── architecture/
│       └── decisions/                  # ADRs somente para mudanças relevantes
├── tests/                              # Testes cross-stack somente se necessários
├── docker-compose.yml
├── .dockerignore
├── .env.example
├── .gitignore
├── package-lock.json
├── package.json                        # Workspaces e interface CLI do projeto
├── tsconfig.base.json
└── README.md
```

### Structure Rules

- `apps/api` e `apps/web` são os únicos workspaces iniciais.
- Testes unitários ficam próximos do código quando isso melhora descoberta; integrações com PostgreSQL e API ficam nas pastas de teste da aplicação correspondente.
- `tests/` na raiz só recebe cenários que realmente atravessem web e API. Não será criado framework E2E adicional apenas para preencher a pasta.
- `packages/` não existe inicialmente. Será criado somente quando houver código genuinamente compartilhado que não pertença a uma aplicação.
- O contrato OpenAPI é a fronteira entre aplicações; modelos Prisma e entidades de domínio permanecem em `apps/api`.
- Configurações comuns permanecem pequenas em `tsconfig.base.json` e scripts raiz. Configurações específicas ficam com cada aplicação.
- Diagramas principais permanecem em Mermaid dentro deste documento. ADRs registram apenas mudanças arquiteturais posteriores que alterem uma decisão aprovada.
- Docker Compose coordena PostgreSQL, API e web; Dockerfiles em `apps/api` e `apps/web`. A referência operacional para o avaliador é o `README.md`.
- A árvore acima reflete a estrutura implementada do monorepo de aplicações; artefatos de processo AIOS podem existir localmente sem fazer parte da entrega pública.

## Development Workflow

O caminho de execução local principal é Docker Compose fullstack. Alternativa: PostgreSQL via Compose e API/web no host via npm. O `README.md` é a referência principal de setup e comandos. No Compose, a API aplica `prisma migrate deploy` no entrypoint.

### Prerequisites

```bash
docker --version
docker compose version
node --version   # 24.x LTS
npm --version
```

### Initial Setup

```bash
cp .env.example .env
npm ci
docker compose up -d postgres
npm run prisma:generate
npm run prisma:migrate:deploy
```

Não há `db:seed`. Popule dados pela UI, pela API ou pelo smoke opcional documentado no README.

### Development Commands

```bash
# PostgreSQL (Compose)
docker compose up -d postgres

# API e web no host
npm run dev:api
npm run dev:web
# ou ambos: npm run dev

# Migrations Prisma
npm run prisma:generate
npm run prisma:migrate:deploy
npm run prisma:migrate:status

# Contrato
npm run openapi:export

# Quality gates
npm run lint
npm run typecheck
npm test
npm run build
```

Os nomes acima correspondem aos scripts raiz implementados. Detalhes adicionais de persistência estão em `apps/api/prisma/README.md`.

### Docker Compose Lifecycle

Caminho principal (`docker compose up --build`):

1. `postgres` inicia e passa no healthcheck;
2. `api` aplica `prisma migrate deploy` no entrypoint e sobe o NestJS;
3. `web` (nginx + SPA) sobe e faz proxy de `/api`, `/docs` e `/openapi.json` para a API.

Seed opcional: `SEED_ON_START=1` no entrypoint da API, ou `docker compose exec api node apps/api/prisma/seed.mjs`. Volumes preservam o banco local até remoção intencional.

Alternativa de desenvolvimento: `docker compose up -d postgres` + `npm run prisma:migrate:deploy` + `dev:api` / `dev:web` no host.

### Environment Configuration

```bash
# PostgreSQL / Compose
POSTGRES_DB=agro_brain
POSTGRES_USER=agro_brain
POSTGRES_PASSWORD=local_only_change_me
POSTGRES_PORT=5432
WEB_PORT=8080
API_PORT=3000

# Backend (no Compose, host do banco é `postgres`)
NODE_ENV=production
PORT=3000
DATABASE_URL=postgresql://agro_brain:local_only_change_me@postgres:5432/agro_brain
CORS_ORIGIN=http://localhost:8080,http://127.0.0.1:8080,http://localhost:5173,http://127.0.0.1:5173
LOG_LEVEL=info
SEED_ON_START=0

# Frontend (bake no build da imagem web; same-origin via nginx)
VITE_API_BASE_URL=/api/v1
```

Valores são exemplos locais para `.env.example`, não credenciais de ambientes publicados. O frontend nunca recebe `DATABASE_URL` ou qualquer segredo. No caminho npm no host, `DATABASE_URL` usa `localhost` em vez de `postgres`.

### Incremental Implementation Workflow

1. SM/PO cria e aprova uma story com critérios de aceite.
2. Dev implementa o menor incremento vertical ou de fundação necessário.
3. Regras e API são validadas por testes e comandos CLI antes da tela correspondente.
4. Frontend integra contra o contrato OpenAPI aprovado.
5. Quality gates da raiz passam antes da conclusão da story.
6. Checklist e file list da story são atualizados.
7. Alterações relacionadas formam commits pequenos com Conventional Commits.

Nenhuma automação executa push. Push, PR e release permanecem sob autoridade do DevOps e exigem autorização explícita.

## Deployment Architecture

### Required Distribution Strategy

A entrega obrigatória é local e containerizada. Docker Compose sobe PostgreSQL, API e web; o `README.md` documenta esse fluxo como caminho principal. Deploy em nuvem com URL pública permanece bônus **não implementado**.

**Frontend:**

- Produção local: imagem nginx (`apps/web/Dockerfile`) servindo a SPA e fazendo proxy same-origin para a API.
- Desenvolvimento: Vite (`npm run dev:web`) com proxy `/api`.
- A URL da API no bundle Compose é relativa (`/api/v1`).

**Backend:**

- Produção local: imagem Node (`apps/api/Dockerfile`) com entrypoint que aplica `prisma migrate deploy` e inicia `node apps/api/dist/main.js`.
- Desenvolvimento: NestJS (`npm run dev:api`) em Node.js 24 LTS; migrations via scripts npm da raiz.
- API permanece stateless; estado persistente reside no PostgreSQL.

**Database:**

- Imagem PostgreSQL 18 na última patch validada, orquestrada pelo Compose.
- Healthcheck de prontidão e volume nomeado.
- Porta do banco é publicada no host para desenvolvimento e avaliação local (ver `.env` / README).

### Local Runtime Diagram

```mermaid
flowchart TB
    Browser[Navegador] -->|HTTP :8080| Web[web nginx SPA]
    Web -->|proxy /api| Api[api NestJS]
    Api -->|PostgreSQL protocol| Db[(PostgreSQL)]
    ApiEntrypoint[prisma migrate deploy] --> Db
    Db -. readiness .-> Api
    Api --> Stdout[JSON stdout/stderr]
```

### Runtime Notes

- Compose publica `postgres`, `api` e `web`.
- Migrations no boot da API usam `prisma migrate deploy` (não `migrate dev`).
- Cloud/URL pública permanece fora do escopo; Compose local atende a distribuição pedida pelo desafio.
- Healthcheck do PostgreSQL e da API vêm do Compose; readiness da API é `GET /api/v1/health`.

### Environments

| Ambiente | Frontend | Backend | Banco | Finalidade |
| --- | --- | --- | --- | --- |
| Local (principal) | Compose `web` → `http://localhost:8080` | Compose `api` → `:3000` | PostgreSQL via Compose | Avaliação / distribuição |
| Local (dev host) | `npm run dev:web` → `:5173` | `npm run dev:api` → `:3000` | PostgreSQL via Compose | Hot reload |
| Test | processo de teste/jsdom | Nest test app | PostgreSQL isolado | Testes automatizados |

Staging e produção em nuvem não são definidos. O bônus de publicação na internet permanece fora do escopo atual.

### CI/CD Position

CI/CD não é requisito explícito do desafio. Se adotado como melhoria de avaliação, deve apenas reproduzir `lint`, `typecheck`, testes e build já executáveis localmente. Criação do workflow, push e gestão de PR pertencem ao DevOps; esta arquitetura não cria pipeline nesta etapa.

## Security and Performance

### Security Requirements

#### Frontend

- Nenhum segredo é incluído em variáveis `VITE_*`, bundle ou storage do navegador.
- Conteúdo do usuário é renderizado por bindings React; `dangerouslySetInnerHTML` não é necessário.
- Formulários validam para feedback, sem serem tratados como fronteira de segurança.
- O servidor estático aplica headers básicos de segurança quando isso couber em configuração curta; uma CSP compatível com os assets locais deve evitar scripts inline desnecessários.
- O frontend não armazena CPF/CNPJ fora do cache em memória necessário à tela; não há persistência em `localStorage`.

#### Backend

- `ValidationPipe` rejeita propriedades desconhecidas e entradas malformadas.
- Regras de domínio e constraints do banco permanecem obrigatórias independentemente do cliente.
- Prisma ou SQL parametrizado impedem interpolação de entrada em queries.
- CORS aceita somente a origem configurada; wildcard não é o padrão.
- Headers HTTP básicos podem ser aplicados por middleware consolidado, sem política complexa para o ambiente local.
- Respostas de erro não expõem stack, SQL, paths internos ou variáveis de ambiente.
- Logs aplicam redaction centralizada para documento e segredos.
- `DATABASE_URL` existe somente no backend/migration e não é enviado ao frontend.
- O container do PostgreSQL segue a imagem oficial; API e web no host não dependem de imagem de aplicação nesta entrega.

#### Authentication Boundary

Autenticação e autorização estão fora do README e do PRD. Consequentemente, qualquer cliente com acesso de rede à API pode consultar e alterar dados. Isso é um risco aceito apenas para execução local do teste. CORS não é mecanismo de autorização. Uma publicação pública futura exige decisão de produto e revisão de segurança antes do deploy.

Rate limiting não será introduzido no ambiente local sem requisito ou exposição pública. Se o bônus de cloud for adotado, autenticação, autorização, TLS, rate limiting, proteção de rede e gestão de segredos deixam de ser opcionais e precisam de nova decisão arquitetural.

### Data Protection

- CPF/CNPJ é necessário ao produto e retornado somente nos contratos que realmente exibem o produtor.
- Listagens podem omitir ou mascarar documento quando a tela não precisar do valor integral; isso será fechado com UX sem alterar persistência.
- Banco local usa credenciais exclusivas do projeto, não credenciais reais compartilhadas.
- Backups, criptografia gerenciada e retenção são preocupações de eventual produção, não requisitos deste teste local.
- Fixtures usam dados sintéticos e devem ser identificáveis como demonstração.

### Performance Strategy

#### Frontend

- Vite produz bundle otimizado; divisão de código por rota só será aplicada onde reduzir dependência relevante, especialmente para o dashboard/gráficos.
- RTK Query evita requisições duplicadas e mantém dados durante refetch quando apropriado.
- Tabelas renderizam apenas a página retornada pela API.
- Componentes de gráfico recebem dados já transformados e não repetem agregações em cada render.
- Otimização por memoização só será aplicada após identificar recomputação relevante; não haverá `useMemo`/`memo` por padrão.

#### Backend and Database

- API stateless permite réplicas futuras, mas uma instância é suficiente para o teste.
- Listagem global de produtores seleciona campos necessários e usa paginação.
- Relações são carregadas de forma explícita para evitar N+1 e árvores completas involuntárias.
- Dashboard agrega no PostgreSQL com `COUNT`, `SUM` e `GROUP BY`, dentro de leitura consistente.
- Índices atendem FKs, unicidade e join por cultura; novos índices dependem de `EXPLAIN` e volume observado.
- Writes multi-tabela usam transações curtas; locks de cultura têm escopo de linha e duração da transação.
- Readiness detecta indisponibilidade do PostgreSQL sem introduzir stack externa.

### Reliability

- Constraints mantêm integridade mesmo fora do transporte HTTP.
- Transações impedem exclusões e associações parciais.
- Erros conhecidos são determinísticos e possuem códigos estáveis.
- Migrations executam antes da API e falham explicitamente.
- Shutdown encerra conexões e deixa requests em andamento finalizarem dentro do comportamento suportado pelo NestJS/servidor.
- Base vazia é um estado válido no dashboard e nas coleções.

### Explicit Non-Goals

Não há metas inventadas de latência, throughput, disponibilidade, cobertura ou tamanho de bundle. Redis, cache distribuído, filas, materialized views, read replicas e autoscaling não fazem parte da implementação obrigatória. Essas opções só poderão ser reavaliadas com medição e necessidade concreta.

## Testing Strategy

Os testes seguem uma pirâmide orientada ao risco. Regras puras recebem cobertura unitária rápida; persistência e contrato HTTP são exercitados contra PostgreSQL real; páginas React são testadas pelo comportamento observado pelo usuário. Não há meta numérica de cobertura porque o README não a define.

### Testing Pyramid

```text
             Smoke fullstack documentado
                    /          \
          API integration    Frontend pages
             /                       \
    Persistence integration      UI components
             \                       /
       Domain and application unit tests
```

### Test Organization

```text
apps/api/
├── src/**/*.spec.ts                  # Domínio e application services
└── test/
    ├── fixtures/                     # Builders sintéticos e determinísticos
    ├── integration/                  # Repositories + PostgreSQL real
    └── api/                          # Nest app + Supertest + PostgreSQL real

apps/web/src/
├── features/**/*.test.tsx            # Fluxos e formulários
├── components/**/*.test.tsx          # UI reutilizável com comportamento
└── test/                              # Render com providers e mocks HTTP

tests/
└── smoke/                             # Apenas se um smoke cross-stack automatizado agregar valor
```

Testes permanecem próximos da unidade responsável; fixtures compartilhadas existem apenas no escopo em que são reutilizadas.

### Backend Unit Tests

- Validador de CPF/CNPJ testa formatos aceitos, algoritmo, tamanho, caracteres inesperados e normalização.
- Regra de áreas testa decimal exato e todos os limites funcionais.
- Normalização de cultura e safra testa trim, espaços, caixa, Unicode NFC e preservação de acentos.
- Application services são testados quando coordenam comportamento, como estado final de PATCH, tradução de ausência de pai ou invalidação de duplicidade pré-detectada.
- Exclusão agregada testa comando único ao port transacional e propagação de falha, sem simular detalhes Prisma.
- Controllers triviais não recebem testes unitários que apenas confirmem chamadas; seu comportamento é coberto pela API.

### Persistence Integration Tests

Executam contra PostgreSQL real com migrations aplicadas e banco exclusivo de teste. Verificam:

- constraints `UNIQUE`, FKs e `CHECK`;
- mapeamento decimal e preservação de precisão;
- traduções de conflitos concorrentes;
- `COUNT`, `SUM`, `GROUP BY` e semântica do dashboard;
- SQL raw parametrizado, quando existir;
- transações de associação/desassociação e limpeza de culturas órfãs;
- rollback integral da exclusão agregada;
- locking pontual suficiente para associação e remoção concorrentes.

O isolamento usa limpeza explícita/truncation entre testes ou transações compatíveis. O comando de reset exige uma URL identificada como teste e nunca aponta para o banco local de demonstração por padrão. Testes concorrentes coordenam o início das transações por barreira controlada e observável, sem depender de delays ou timing acidental.

O quality gate `npm test` prepara deterministicamente um PostgreSQL isolado via Docker Compose de teste, aplica migrations, executa as suítes e encerra os recursos criados pelo próprio comando. Suítes unitárias podem ser executadas separadamente sem Docker; a suíte completa não depende de seed demonstrativo nem de estado manual prévio.

### API Integration Tests

Supertest inicia uma aplicação NestJS representativa, incluindo pipes, filters, interceptors, repositories e PostgreSQL real. Os testes verificam body, status, headers, efeitos persistidos e contrato uniforme de erro. Casos principais:

- `201`, `200` e `204` nos fluxos válidos;
- `400` para DTO, CPF/CNPJ e áreas inválidas;
- `404` para produtor, fazenda ou safra inexistente;
- `409` para documento, safra ou cultura duplicados;
- `503` quando readiness não alcança PostgreSQL;
- distinção entre readiness indisponível (`503`) e exceção interna inesperada (`500`);
- `requestId` em erros e ausência de detalhes internos;
- exclusão destrutiva remove descendentes e não deixa culturas órfãs;
- paginação de produtores mantém metadados coerentes.

A especificação OpenAPI exportada recebe validação sintática e um teste de contrato que confirma presença das rotas, métodos, schemas e respostas essenciais. O teste evita snapshot integral frágil e verifica somente decisões arquiteturais relevantes.

Testes do pipeline de logging capturam a saída estruturada e confirmam correlação por `requestId` e redaction centralizada. CPF/CNPJ completo, `DATABASE_URL`, corpos sensíveis e stack em respostas nunca podem aparecer; stack permanece permitida apenas no log interno de erro inesperado.

### Frontend Tests

Jest e React Testing Library renderizam componentes com router, store e tema reais de teste. A fronteira HTTP é simulada no nível da API, retornando os mesmos DTOs e erros documentados; testes não mockam detalhes internos dos componentes.

- Formulários exibem erros de formato e campos obrigatórios.
- Erros `400`, `404` e `409` são apresentados no contexto correto.
- Loading, refetch, erro e empty state são observáveis.
- Confirmação de exclusão comunica a remoção de descendentes e só então dispara a mutation.
- Invalidação atualiza lista, detalhe e dashboard após operações relevantes.
- Dashboard vazio mostra zeros sem fatias artificiais.
- Dashboard populado mostra cards, labels, legendas e valores das três distribuições.
- Consultas privilegiam role, label e texto visível; `data-testid` é exceção.

### Required Behavior Matrix

| Cenário | Unidade principal | Expectativa |
| --- | --- | --- |
| CPF válido | Domínio + API | Cadastro aceito |
| CPF inválido | Domínio + API + frontend | `400` e feedback claro |
| CNPJ válido | Domínio + API | Cadastro aceito |
| CNPJ inválido | Domínio + API + frontend | `400` e feedback claro |
| Documento duplicado | Persistência + API | Constraint final e `409` |
| Produtor sem propriedades | API + frontend | Estado válido e lista vazia |
| Múltiplas propriedades | API + frontend | Todas vinculadas ao produtor correto |
| Soma de áreas igual ao total | Domínio + persistência + API | Aceita |
| Soma de áreas menor que o total | Domínio + persistência + API | Aceita |
| Soma de áreas maior que o total | Domínio + persistência + API + frontend | Backend rejeita com `400`; frontend apresenta o erro recebido |
| Áreas negativas, inválidas ou não finitas | Domínio + persistência/API conforme camada | Rejeita sem persistir |
| PATCH altera apenas uma área | Application + API | Valida contra os demais valores persistidos do estado final |
| Fazenda sem safra | API + frontend | Estado válido |
| Safra sem cultura | API + frontend | Estado válido |
| Múltiplas safras | API + frontend | Relações preservadas por fazenda |
| Safra equivalente por caixa/espaço na mesma fazenda | Domínio + persistência + API | Constraint final e `409` |
| Mesmo rótulo de safra em fazendas diferentes | Persistência + API | Aceito por escopo de unicidade local à fazenda |
| Múltiplas culturas | Persistência + API + frontend | Associações distintas preservadas |
| Mesma cultura na mesma safra | Persistência + API | Constraint final e `409` |
| Mesma cultura em safras diferentes | Persistência + dashboard | Duas associações válidas e duas ocorrências |
| Variação de caixa/espaço no nome da cultura | Domínio + persistência | Reutiliza cultura canônica |
| Cultura com e sem acento | Domínio + persistência | Permanece distinta; acentos não são removidos |
| Exclusão de produtor com descendentes | Persistência + API | Tudo removido atomicamente, inclusive órfãos aplicáveis |
| Falha durante exclusão | Persistência | Rollback integral |
| Dashboard vazio | Persistência + API + frontend | Totais zero e arrays/estados vazios |
| Múltiplos estados | Persistência + API + frontend | Contagem por texto normalizado armazenado |
| Múltiplas culturas | Persistência + API + frontend | Contagem por ocorrências em safras |
| Uso do solo | Persistência + API + frontend | Somas exatas de área agricultável e vegetação |
| Erro inesperado | Filter + API | `500` seguro, log correlacionado e sem stack na resposta |
| PostgreSQL indisponível no readiness | API | `503`, sem ser convertido em `500` genérico |
| Contrato OpenAPI exportado | Contract test | Documento válido e rotas essenciais presentes |
| Logging com dados sensíveis | Logging test | Redaction central e `requestId` preservados |

### Fullstack Verification

O caminho obrigatório de integração fullstack segue o README: subir PostgreSQL via Compose, aplicar migrations Prisma, subir API/web com `npm run dev:api` / `npm run dev:web` e verificar os fluxos principais no navegador e por chamadas HTTP documentadas (incluindo o smoke opcional). Automação browser end-to-end com ferramenta adicional não é obrigatória.

Não há seed demonstrativo. Fixtures automatizadas são independentes; nenhum teste pressupõe seed prévio.

### Test Quality Rules

- Testar resultados e efeitos, não métodos privados ou quantidade de chamadas internas sem significado de negócio.
- Usar fixtures pequenas e legíveis; cenários de concorrência ficam restritos aos riscos identificados.
- Não usar snapshots extensos de JSON ou DOM como substitutos de assertions relevantes.
- Nenhum teste depende de ordem ou de dados deixados por outro teste.
- Falhas devem indicar a regra quebrada e permitir reprodução local.

## Coding Standards

Esta seção contém somente regras específicas que preservam decisões da arquitetura. Convenções genéricas permanecem sob ESLint, TypeScript e formatador do projeto.

### Critical Fullstack Rules

- **Requirement traceability:** comportamento novo deve apontar para requisito, decisão arquitetural aprovada ou story; não inventar features durante implementação.
- **Story first:** nenhum código de produto, migration ou schema é criado sem story válida e aprovada.
- **Domain independence:** validação de CPF/CNPJ, normalização e regra de áreas não importam NestJS, Prisma, HTTP ou React.
- **Decimal boundary:** áreas permanecem strings no contrato; o domínio usa representação exata validada pelo Data Engineer e nunca depende de `Prisma.Decimal`.
- **Persistence boundary:** controllers e frontend nunca acessam Prisma; modelos Prisma não escapam dos repositories.
- **HTTP boundary:** controllers apenas traduzem contrato e delegam; status e erros passam pelo mapeamento central.
- **API calls:** componentes React não chamam `fetch` diretamente; toda comunicação passa pela API slice RTK Query.
- **State ownership:** dados remotos não são duplicados em slices; formulário e apresentação permanecem locais enquanto não houver compartilhamento real.
- **Environment access:** somente módulos de configuração leem `process.env`/`import.meta.env`; código de negócio usa configuração tipada.
- **Sensitive data:** CPF/CNPJ completo, connection strings e corpos sensíveis nunca são enviados ao logger; redaction é centralizada.
- **Database integrity:** mudanças em relações ou áreas preservam constraints, transações e tratamento de conflitos concorrentes.
- **Raw SQL:** somente parametrizado, dentro da persistência/migration, justificado por limitação concreta do Prisma e coberto por integração.
- **OpenAPI synchronization:** alteração de rota ou DTO atualiza e valida a especificação exportada na mesma story.
- **Absolute imports:** usar aliases `@/` entre áreas da aplicação; imports relativos são aceitáveis somente dentro do mesmo módulo/feature.
- **No barrel by default:** arquivos `index.ts` só existem quando definem uma API pública clara e não criam ciclos ou carregamento excessivo nos testes.
- **No speculative abstraction:** extrair interface, package ou componente compartilhado apenas quando houver fronteira ou reuso concreto.

### Naming Conventions

| Elemento | Frontend | Backend/Database | Exemplo |
| --- | --- | --- | --- |
| Componentes/classes | `PascalCase` | `PascalCase` | `ProducerForm`, `FarmService` |
| Hooks/funções/variáveis | `camelCase` | `camelCase` | `useGetProducerQuery`, `validateAreas` |
| Arquivos React | `PascalCase.tsx` para componente | — | `DashboardPage.tsx` |
| Arquivos backend | — | `kebab-case` + papel | `producer.controller.ts` |
| Rotas REST | — | plural em `kebab-case` | `/api/v1/producers` |
| DTOs | tipos em `PascalCase` | classes em `PascalCase` | `CreateFarmRequest` |
| Tabelas/colunas | — | `snake_case` plural/singular por coluna | `harvest_crops`, `producer_id` |
| Constraints/índices | — | entidade, campos e propósito | `harvests_farm_label_key_unique` |
| Códigos de erro | — | `UPPER_SNAKE_CASE` | `INVALID_FARM_AREAS` |
| Variáveis de ambiente | `UPPER_SNAKE_CASE` | `UPPER_SNAKE_CASE` | `VITE_API_BASE_URL`, `DATABASE_URL` |
| Testes | comportamento esperado | comportamento esperado | `rejects duplicate document` |

### Formatting and Static Analysis

- TypeScript usa modo strict nas duas aplicações.
- ESLint e formatter possuem configuração raiz compatível com os workspaces.
- Warnings relevantes não são ignorados sem justificativa localizada.
- Imports não usados, `any` implícito e promises não tratadas são bloqueados pelos quality gates quando suportado pela configuração adotada.

## Error Handling Strategy

### Error Flow

```mermaid
sequenceDiagram
    participant DB as PostgreSQL
    participant Repo as Repository
    participant App as Application/Domain
    participant HTTP as Global Exception Filter
    participant Client as RTK Query Error Mapper
    participant UI as Page/Form

    alt Constraint conhecida
        DB-->>Repo: unique / FK / check violation
        Repo-->>App: Erro tipado sem código Prisma exposto
    else Regra de domínio
        App->>App: Produz erro com code e details seguros
    else DTO inválido
        HTTP->>HTTP: Normaliza ValidationPipe error
    end
    App-->>HTTP: Erro conhecido ou inesperado
    HTTP->>HTTP: Anexa requestId e define status
    HTTP-->>Client: ApiErrorResponse
    Client->>Client: Converte transporte para AppError
    Client-->>UI: Erro normalizado
    UI-->>UI: Campo, estado contextual ou fallback
```

### Error Response Format

```typescript
interface ApiErrorResponse {
  error: {
    code: string;
    message: string;
    details?: {
      fields?: Array<{
        field: string;
        code: string;
        message: string;
      }>;
      [key: string]: unknown;
    };
    timestamp: string;
    requestId: string;
  };
}
```

Detalhes de campo usam nomes do contrato público e nunca paths Prisma. `message` é segura para usuário; logs preservam diagnóstico técnico correlacionado sem alterar a resposta.

### Backend Error Handling

- ValidationPipe usa uma factory central para produzir `400` no formato padrão.
- Erros de domínio carregam `code`, mensagem segura e detalhes opcionais, sem status HTTP.
- O exception filter mantém uma tabela explícita entre categorias e status.
- Repositories traduzem somente erros Prisma/PostgreSQL conhecidos. Erro desconhecido não é convertido em conflito genérico.
- Violações de `CHECK` esperadas são normalmente prevenidas pelo domínio; se o banco for a última barreira, retornam o mesmo código de regra com `400`.
- Unique de documento, safra ou cultura retorna `409`; FK que representa pai ausente retorna `404` quando essa interpretação for segura, e conflito de estado retorna `409`.
- Erros inesperados retornam `500` com `INTERNAL_ERROR` e são logados uma vez no boundary global.
- Readiness sem PostgreSQL retorna `503` com `SERVICE_NOT_READY` e nível de log proporcional.
- `requestId` recebido em formato permitido pode ser propagado; caso contrário, a API gera um novo identificador.
- Stack, query, payload e dados sensíveis nunca entram na resposta.

### Frontend Error Handling

O API client converte falhas HTTP e de rede para um único `AppError`. Páginas não interpretam shapes específicos do `fetchBaseQuery`.

- `400` com `details.fields` alimenta erros dos campos correspondentes; regra global aparece no formulário.
- `404` em página de detalhe mostra estado not-found; ausência de pai durante mutation mostra mensagem contextual.
- `409` mantém os valores informados e permite correção, por exemplo documento ou cultura já existente.
- `500` e falha de rede mostram mensagem segura e opção de tentar novamente quando a operação for idempotente ou a consulta puder ser repetida.
- Após falha de mutation com resultado incerto, o frontend refaz a query relevante antes de permitir repetição cega.
- Erros de dashboard não apagam dados anteriores durante refetch; a UI sinaliza que a atualização falhou.
- Toasts não substituem mensagens persistentes em formulários ou estados de página.

### Stable Error Codes

| Código | Status típico | Uso |
| --- | --- | --- |
| `VALIDATION_ERROR` | `400` | Shape, tipo ou campos do DTO |
| `INVALID_DOCUMENT` | `400` | Formato ou algoritmo de CPF/CNPJ |
| `INVALID_FARM_AREAS` | `400` | Decimal inválido, negativo ou soma acima do total |
| `DOCUMENT_ALREADY_EXISTS` | `409` | Documento normalizado duplicado |
| `HARVEST_ALREADY_EXISTS` | `409` | Rótulo normalizado repetido na fazenda |
| `HARVEST_CROP_ALREADY_EXISTS` | `409` | Cultura repetida na safra |
| `RESOURCE_NOT_FOUND` | `404` | Recurso solicitado ausente |
| `SERVICE_NOT_READY` | `503` | PostgreSQL indisponível no readiness |
| `INTERNAL_ERROR` | `500` | Falha inesperada |

Novos códigos só são adicionados quando o cliente precisa distinguir um comportamento. Mensagens textuais não são usadas como chave de lógica no frontend.

## Monitoring and Observability

### Monitoring Stack

- **Frontend monitoring:** estados de erro visíveis na UI e console de desenvolvimento para falhas inesperadas; sem SDK externo.
- **Backend monitoring:** logs JSON em stdout/stderr e endpoint de readiness.
- **Error tracking:** correlação por `requestId` nos logs locais; sem serviço externo.
- **Performance monitoring:** duração das requests e contexto de rota nos logs; sem APM.
- **Database visibility:** status de conectividade no readiness e logs controlados de erro; query logging detalhado fica desabilitado por padrão.

Essa estratégia atende o requisito de logs e facilita diagnóstico durante avaliação. Prometheus, Grafana, OpenTelemetry, Sentry, ELK e serviços similares permanecem fora do escopo.

### Structured Log Shape

```typescript
interface StructuredLog {
  timestamp: string;
  level: 'debug' | 'log' | 'warn' | 'error' | 'fatal';
  message: string;
  service: 'agro-brain-api';
  environment: string;
  requestId?: string;
  method?: string;
  route?: string;
  statusCode?: number;
  durationMs?: number;
  errorCode?: string;
  resourceType?: string;
  resourceId?: string;
}
```

Campos são adicionados apenas quando disponíveis. IDs técnicos podem ser registrados; CPF/CNPJ, nomes, payloads, connection strings e SQL com valores não entram no log estruturado comum.

### Logged Events

- Bootstrap concluído, versão da aplicação e ambiente, sem configuração sensível.
- Falha de configuração no startup, identificando apenas a chave inválida/ausente.
- Request concluída com método, rota parametrizada, status, duração e `requestId`.
- Erro de domínio relevante com `errorCode`, nível e identificadores técnicos mínimos.
- Conflito de constraint traduzido, sem expor nome interno quando desnecessário.
- Erro inesperado com stack interna e contexto redigido.
- Mudança de readiness ou falha de conectividade relevante, evitando log repetitivo por probe saudável.
- Shutdown iniciado/concluído e erro de encerramento de conexão.

Não serão registrados eventos de sucesso para cada operação de domínio além do request log, evitando duplicação e ruído.

### Log Levels

| Nível | Uso |
| --- | --- |
| `debug` | Diagnóstico local temporário e sem dados sensíveis |
| `log` | Startup, shutdown e requests bem-sucedidas relevantes |
| `warn` | Validações anômalas, conflitos esperados e readiness degradada |
| `error` | Falhas inesperadas de request ou integração com banco |
| `fatal` | Falha que impede bootstrap ou continuidade do processo |

Erros `400` comuns não precisam gerar stack nem nível `error`. O nível final deve refletir impacto operacional, não apenas o status HTTP.

### Request Correlation and Redaction

Um middleware/interceptor estabelece `requestId`, mede duração e registra a request após conclusão. O mesmo identificador é devolvido no header e em erros. O logger central aplica allowlist de campos estruturados e redaction de chaves sensíveis em objetos antes da serialização.

Testes automatizados capturam logs para garantir que documentos completos, senhas, `DATABASE_URL`, authorization headers futuros e payloads não apareçam. Chamadas individuais não são responsáveis por lembrar cada máscara.

### Readiness

`GET /api/v1/health` executa uma verificação leve de conectividade com PostgreSQL:

- `200` quando processo e banco estão prontos;
- `503` quando a aplicação não consegue acessar o banco;
- resposta sem versão detalhada de dependências, credenciais ou stack.

Não haverá endpoint de métricas nem liveness separado neste teste. Se a aplicação for publicada e orquestrada futuramente, liveness e readiness podem ser separados conforme a plataforma.

### Operational Signals

Sem infraestrutura externa, os logs permitem observar qualitativamente:

- volume de requests por rota;
- distribuição de status e códigos de erro;
- duração das requests;
- falhas de conectividade com banco;
- conflitos de unicidade e validações recorrentes.

Não são definidos alertas, retenção, SLA ou thresholds numéricos. As métricas de negócio exibidas no dashboard não são confundidas com monitoramento operacional.

## Accessibility and Responsive Baseline

O README não define meta WCAG, navegadores ou breakpoint obrigatório. Ainda assim, a implementação deve preservar uma baseline técnica verificável sem transformar acessibilidade em escopo funcional novo:

- usar elementos HTML semânticos e labels associados aos campos;
- manter navegação por teclado e foco visível;
- mover/restaurar foco corretamente em diálogos e após ações destrutivas;
- associar mensagens de erro aos campos por atributos acessíveis;
- fornecer títulos, legendas e valores textuais para gráficos;
- não comunicar estado somente por cor;
- testar queries por role/label e fluxos de teclado relevantes com React Testing Library;
- evitar larguras fixas que impeçam uso básico em viewport menor.

Uma meta formal de conformidade, matriz de navegadores e refinamento responsivo dependem do UX Design Expert e permanecem decisões pendentes, não requisitos inferidos do README.

## Dependency Management

- O lockfile fixa versões patch exatas na story de fundação; a tabela de stack define majors/minors aprovadas, não substitui o lockfile.
- O bootstrap valida compatibilidade de Node.js, NestJS, Prisma, Jest, TypeScript e Vite antes do primeiro incremento funcional.
- Dependências diretas devem possuir finalidade documentada e licença compatível com distribuição pública do teste.
- Um inventário/licence check simples na fundação confirma licenças das dependências diretas; dependência com licença incompatível deve ser substituída antes de implementação funcional.
- Atualizações de patch/minor passam por lint, typecheck, testes e build. Mudança major exige revisão de impacto arquitetural.
- Não há fallback para PostgreSQL indisponível porque consistência é preferível a operar sem persistência; readiness informa indisponibilidade.
- Não existem integrações de terceiros, quotas ou credenciais externas no escopo.

## Documentation Plan

- `README.md` (referência principal): `docker compose up --build` como caminho principal; alternativa npm no host; testes; Swagger/OpenAPI; cloud fora de escopo.
- OpenAPI executável: exportado e validado por comando, com schemas, exemplos e erros.
- Este documento: arquitetura fullstack alinhada ao Compose fullstack (Postgres + API + web).
- ADRs: somente quando uma decisão posterior alterar uma baseline relevante deste documento.
- Troubleshooting mínimo: conflitos de porta, readiness do PostgreSQL, migrations e reset seguro do banco de testes.

Comentários de código explicam decisões não óbvias, não repetem o que tipos e nomes já expressam.

## Resolved Decisions and Pending Validations

| Item do PRD | Decisão arquitetural | Estado |
| --- | --- | --- |
| DEC-001 | CPF/CNPJ normalizado é único | Resolvido |
| DEC-002 | Produtor possui exatamente um documento; tipo é derivado | Resolvido |
| DEC-003 | API aceita dígitos ou máscara completa conhecida; banco armazena dígitos | Resolvido |
| DEC-004 | Estado é texto obrigatório na API; UI usa select de 27 UFs (ADR-001) | Resolvido |
| DEC-005 | Cidade/estado: trim na API; UI UF + autocomplete IBGE com fallback (ADR-001) | Resolvido |
| DEC-006 | Áreas: strings decimais com ≤ 2 casas fracionárias no contrato/domínio; `NUMERIC` sem typmod no banco (ADR-004) | Resolvido |
| DEC-007 | Zero é aceito; negativos e não finitos são rejeitados; não há máximo de hectares de negócio | Resolvido |
| DEC-008 | Safra pode existir sem culturas | Resolvido |
| DEC-009 | Mesma cultura não repete na mesma safra | Resolvido |
| DEC-010 | Cultura é catálogo aberto criado sob demanda, sem CRUD próprio | Resolvido como suposição documentada |
| DEC-011 | Exclusão de produtor é destrutiva, explícita e transacional | Resolvido |
| DEC-012 | Somente produtores possuem paginação inicial | Resolvido |
| DEC-013 | Recharts é a biblioteca de gráficos | Resolvido |
| DEC-014 | Padrão visual e responsividade: tokens brand, polish UI, assistências de formulário (ADR-002) | Resolvido |
| DEC-015 | Detalhe da fazenda: hierarquia visual, resumo de áreas, safras/culturas read/edit (ADR-003) | Resolvido |
| DEC-016 | Limites de transporte: textos livres ≤ 120; `state` ≤ 2; documento máscara ≤ 18 (ADR-004) | Resolvido |

Validações obrigatórias antes das respectivas implementações:

1. Data Engineer valida `NUMERIC`, Decimal, `CHECK`, locking e SQL customizado em migration.
2. Story de fundação fixa versões patch e comprova compatibilidade ESM/toolchain.
3. Fundação verifica licenças das dependências diretas.
4. UX Design Expert valida fluxo visual, responsividade mínima e foco dos diálogos/formulários.

## Risks and Future Evolution

### Current Risks

| Risco | Severidade | Mitigação arquitetural |
| --- | --- | --- |
| Mapeamento Prisma limitar ou alterar decimal | Alta | Gate do Data Engineer antes do schema |
| Exclusão agregada remover dados inesperadamente | Alta | Documentação explícita, confirmação UX, transação e testes de rollback |
| Concorrência criar/remover culturas incorretamente | Média | Unique constraints, transação, lock por linha e testes sincronizados |
| Estado textual fragmentar dashboard | Média | UI recomenda UF; API documenta limitação de agrupamento textual; ADR-001 |
| IBGE indisponível no browser | Baixa | Fallback para digitação manual de cidade; cache por UF || OpenAPI divergir da API | Média | Exportação e contract test na mesma story |
| Toolchain recente apresentar incompatibilidade | Média | Bootstrap gate mínimo antes de funcionalidade |
| Escopo fullstack gerar incrementos grandes | Média | Stories pequenas, módulos independentes e quality gates por incremento |
| API sem autenticação ser publicada por engano | Alta fora do local | Proibir tratar deploy público como pronto sem nova revisão de segurança |

### Explicit Future Considerations

Somente com necessidade comprovada poderão ser avaliados: deploy em nuvem, autenticação/autorização, paginação de coleções filhas, geração de cliente OpenAPI, browser E2E, **catálogo geográfico server-side**, observabilidade externa, cache ou materialized views. Assistência geográfica **somente no frontend** (UF + IBGE) já está documentada no ADR-001 e não muda o contrato da API. Demais itens permanecem fora do escopo obrigatório.

## Requirements Traceability

| Requisitos | Cobertura arquitetural principal | Origem |
| --- | --- | --- |
| FR-001 a FR-006 | Producer Module, API de produtores, validação documental e unique | README obrigatório |
| FR-007 | Relação `Producer 1:N Farm`, rotas e UI contextual | README obrigatório |
| FR-008 a FR-014 | Farm Module, DTOs, decimal exato e invariável no domínio/banco | README obrigatório |
| FR-015 a FR-017 | Harvest Module, `Crop`, `HarvestCrop` e constraints | README obrigatório |
| FR-018 a FR-022 | Dashboard Module, agregações PostgreSQL e gráficos React | README obrigatório |
| FR-023 e FR-024 | SPA + API REST integrada por OpenAPI | README fullstack/backend |
| NFR-001 a NFR-007 | Monólito modular, camadas, KISS, validação e erros | README/PRD |
| NFR-008 e NFR-009 | Estratégia de testes backend/frontend | README obrigatório |
| NFR-010 | Logs estruturados, redaction e readiness | README obrigatório |
| NFR-011 e NFR-012 | Documentation Plan, Swagger e OpenAPI exportável | README obrigatório |
| NFR-013 a NFR-015 | Docker Compose, PostgreSQL e workflow local | README obrigatório |
| NFR-016 e NFR-017 | Agregações no banco, índices proporcionais e contrato versionado | README obrigatório |
| TR-001 a TR-006 | REST, Docker, PostgreSQL, Prisma, TypeScript e NestJS | README/preferência aprovada |
| TR-007 a TR-012 | React, TypeScript, Redux Toolkit, Jest/RTL, Atomic Design e Emotion | README/preferência aprovada |

## Checklist Results Report

### Executive Summary

**Project type:** fullstack; todas as seções frontend e backend foram avaliadas. A arquitetura frontend está integrada neste documento, assim como diagramas e outline OpenAPI.

**Readiness:** alta para decomposição em épicos/stories e condicional para implementação. Não existe blocker de produto ou desenho sistêmico, mas schema/persistência não devem iniciar antes do gate do Data Engineer; código funcional não deve iniciar antes do bootstrap gate e de story válida.

**Overall applicable pass rate:** aproximadamente 93%. Itens não aplicáveis por escopo — autenticação, terceiros, cloud, SLA, alertas, IaC e performance numérica — não foram contabilizados como falhas.

### Section Analysis

| Seção do checklist | Resultado | Principais observações |
| --- | --- | --- |
| 1. Requirements Alignment | 100% | FRs/NFRs cobertos e rastreados; não há stories ainda por decisão de workflow |
| 2. Architecture Fundamentals | 100% | Diagramas, módulos, dependências e fluxos explícitos |
| 3. Technical Stack & Decisions | 89% | Baselines definidas; versões patch e decimal dependem dos gates de fundação/dados |
| 4. Frontend Design & Implementation | 93% | Features, estado, integração e styling claros; especificação visual detalhada depende de UX |
| 5. Resilience & Operational Readiness | 92% | Transações, readiness e falhas cobertas; produção/cloud não se aplica ao escopo |
| 6. Security & Compliance | 92% | Controles locais claros; ausência de auth é risco aceito apenas localmente |
| 7. Implementation Guidance | 95% | Estrutura, testes, comandos e padrões definidos; UX formal permanece pendente |
| 8. Dependency & Integration Management | 78% | Sem terceiros; licence check e versões exatas são gates ainda não executados |
| 9. AI Agent Implementation Suitability | 100% | Fronteiras, regras e workflow são previsíveis e story-driven |
| 10. Accessibility Implementation | 88% | Baseline e testes comportamentais definidos; sem meta WCAG inventada |

### Must Fix Before Relevant Development

1. Executar o gate do Data Engineer antes de criar schema ou migrations.
2. Criar story válida antes de qualquer código, conforme Constitution.
3. Fixar versões patch, validar ESM/toolchain e licenças na story de fundação.
4. Validar com UX os pontos visuais, responsivos e de foco antes das stories frontend correspondentes.

### Should Fix During Implementation

- Completar OpenAPI executável com schemas e exemplos e manter contract test.
- Manter troubleshooting mínimo no README alinhado aos comandos reais.
- Medir queries do dashboard somente quando houver massa representativa; criar índice adicional apenas com evidência.
- Manter ADR apenas se decisão aprovada mudar.

### AI Implementation Readiness

Os módulos e incrementos possuem responsabilidades pequenas e verificáveis. Hotspots são decimal/Prisma, exclusão agregada, concorrência de culturas e sincronização OpenAPI; todos têm ownership, gate e estratégia de teste definidos. Agentes não devem resolver ambiguidades restantes por conta própria: Data Engineer valida persistência, UX define apresentação e SM/PO cria stories.

### Checklist Verdict

**APPROVED WITH GATES** — arquitetura aprovada para handoff ao Data Engineer e UX Design Expert. A criação de stories deve ocorrer somente após incorporar as validações que alterem critérios técnicos de persistência ou experiência.
