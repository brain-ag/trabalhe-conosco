# ADR-002: Assistência de áreas e polish de UI pós-MVP

- **Status:** Accepted
- **Date:** 2026-09-12
- **Deciders:** Delivery / UX refinement

## Context

Após o CRUD e o dashboard mínimos, refinamentos de UX foram aplicados sem alterar regras de negócio do README: a invariável `agriculturalArea + vegetationArea <= totalArea` continua autoritativa no backend; o frontend apenas antecipa feedback.

## Decision

### Áreas da fazenda

- Com **exatamente dois** campos de área preenchidos e um vazio, o blur calcula o terceiro com aritmética decimal exata (sem `Number`/`float` como autoridade).
- A validação Zod/API permanece a fonte final; o cálculo é assistência, não substitui `INVALID_FARM_AREAS`.

### Padrões visuais e interação

- Tokens de marca: `#185839` (primary) e `#5fbd92` (accent).
- Breadcrumbs alinhados ao tema (links na cor da marca).
- Ações Editar/Excluir em ícones com `aria-label` (produtor, fazenda, safra).
- Card de fazenda: seta à direita no lugar do botão “Abrir”.
- Detalhe do produtor: capa estilo header de rede social (gradiente + iniciais).
- Dashboard: card “Uso do solo” em largura total no grid ≥1024px; métricas com destaque em gradiente verde.
- Lista de produtores: “Voltar ao painel” como botão no mesmo padrão de “Novo produtor”.

## Consequences

- UX mais polida para avaliação do teste técnico, sem expandir escopo funcional.
- Testes RTL passam a mockar IBGE e a considerar autocomplete de áreas no fluxo de formulário.
- Spec de frontend e PRD devem refletir DEC-014 e orientação geográfica como resolvidos na UI.
- Limites posteriores de escala decimal e `maxLength` estão em [ADR-004](./004-input-constraints-and-area-scale.md).

## Alternatives considered

- Botão explícito “Calcular restante” em vez de blur: mais explícito, menos fluido.
- Manter botões textuais Editar/Excluir: ok funcionalmente, menos compacto.
