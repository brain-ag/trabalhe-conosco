# ADR-001: Orientação geográfica no frontend (UF + IBGE)

- **Status:** Accepted
- **Date:** 2026-09-12
- **Deciders:** Delivery / UX refinement

## Context

O README do desafio exige cidade e estado na fazenda, mas não define UF, catálogo geográfico nem normalização (`DEC-004` / `DEC-005` no PRD). A baseline de arquitetura tratava ambos como texto livre na API e no banco.

## Decision

1. **API e persistência permanecem texto livre** (`city`, `state` com trim; sem FK geográfica; sem validação server-side de município ∈ UF). Limites de transporte (`state` ≤ 2 caracteres, textos ≤ 120) estão em [ADR-004](./004-input-constraints-and-area-scale.md) e **não** constituem catálogo geográfico.
2. **Frontend guia o preenchimento:**
   - `state`: select com as **27 UFs** brasileiras (26 estados + DF), valor armazenado como sigla (`SP`, `MG`, …).
   - `city`: combobox com sugestões da API pública do IBGE (`/estados/{UF}/municipios`), filtrada pela UF selecionada, com cache em memória por UF.
3. Ordem do formulário: **Estado antes de Cidade**; cidade desabilitada até haver UF; troca de UF limpa a cidade.
4. Se o IBGE falhar, o usuário ainda digita a cidade manualmente (fallback).

## Consequences

- Melhora UX e consistência do dashboard por estado (siglas uniformes) sem mudar o contrato OpenAPI.
- Introduz dependência **opcional de rede** no browser para sugestões; o CRUD não bloqueia sem IBGE.
- Dados legados / digitação livre de cidade continuam válidos na API.
- Atualiza a seção “External APIs” da arquitetura: IBGE é usado só no frontend como assistência, não como requisito de domínio.

## Alternatives considered

- Bundle estático de municípios: maior payload no SPA.
- Endpoint Nest proxy do IBGE: complexidade e superfície de API desnecessárias para o teste.
- Manter cidade/estado 100% texto livre na UI: pior consistência e mais erro humano.
