# ADR-004: Limites de texto livre e escala decimal das áreas

- **Status:** Accepted
- **Date:** 2026-09-13
- **Deciders:** Delivery / UX refinement

## Context

Após o MVP e o polish de hierarquia (ADR-001–003), a avaliação prática da UI mostrou:

1. Áreas com muitas casas fracionárias (ex.: `200.2012`) poluem formulários, dashboard e mensagens, sem benefício no escopo do desafio.
2. Campos de texto livre sem teto de comprimento permitem payloads desnecessariamente longos e pioram UX.
3. Mensagens de erro da API em inglês e feedbacks duplicados (soma de áreas em vários campos; avisos de cultura repetida) confundem o avaliador.

O README não define escala decimal nem `maxLength`; a baseline usava `NUMERIC` sem typmod e strings decimais sem limite de fração. Esta ADR fecha `DEC-006` na camada de aplicação/contrato sem alterar o DDL.

## Decision

### Áreas (hectares)

- Contrato e domínio aceitam apenas strings decimais finitas não negativas com **no máximo 2 dígitos fracionários** (ex.: `0`, `1250`, `1250.50`).
- Backend: regex de domínio + mensagem `INVALID_FARM_AREAS` / `INVALID_DECIMAL` atualizada.
- Frontend: mesma regra no Zod/`decimal-area`; mensagem de alocação excessiva em **um único path** (`agriculturalArea`).
- Exibição no dashboard: formatação visual arredonda half-up para 2 casas sem usar `Number`/`parseFloat` como autoridade.
- Persistência permanece `NUMERIC` **sem** precision/scale no PostgreSQL (sem migration).

### Texto livre e documento

| Campo | Limite de transporte |
| --- | --- |
| Nome (produtor/fazenda), cidade, rótulo de safra, nome de cultura | `maxLength` **120** (API DTO + Zod + `maxLength` HTML) |
| `state` | `maxLength` **2** (alinha ao select de UF; sem catálogo geográfico server-side) |
| `document` (máscara CPF/CNPJ) | `maxLength` **18** |

- Continua sem catálogo geográfico obrigatório na API (ADR-001); o teto de `state` é limite de string, não validação “município ∈ UF”.

### Feedback de erro (UI)

- Mapper de produtores traduz `INVALID_DOCUMENT` / detalhes de campo para mensagens em português (CPF/CNPJ inválido, formato, tamanho, nome em branco, recurso não encontrado).
- Cultura duplicada: aviso curto sem ecoar o nome; helper some quando já há erro de campo.

## Consequences

- `DEC-006` passa a **Resolvido** na aplicação: escala de apresentação/entrada = 2 casas; banco continua sem typmod.
- OpenAPI/Swagger devem refletir `maxLength` e as descrições de área atualizadas (`npm run openapi:export`).
- Dados já persistidos com mais de 2 casas fracionárias, se existirem, ainda cabem no `NUMERIC`; novos writes pela API/UI são rejeitados.
- README, PRD, architecture e front-end-spec devem citar esta ADR.

## Alternatives considered

- `NUMERIC(p,2)` no banco: migration e risco de truncar legados; desnecessário para o teste.
- Limite só no frontend: avaliador poderia burlar via API/Swagger.
- Escala variável / ilimitada: mantém o problema de UX que motivou a mudança.
