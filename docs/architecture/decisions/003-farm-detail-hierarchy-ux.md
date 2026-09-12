# ADR-003: Hierarquia visual no detalhe da fazenda (áreas + safras/culturas)

- **Status:** Accepted
- **Date:** 2026-09-12
- **Deciders:** Delivery / UX refinement

## Context

A tela de detalhe da fazenda já cobria CRUD de áreas, safras e culturas, mas o peso visual era uniforme: inputs permanentes de “Adicionar cultura” em cada safra, remoção de cultura disponível no estado de leitura e áreas exibidas como texto bruto sem uso/restante. Isso dificultava escanear a hierarquia **Produtor → Fazenda → Safra → Cultura**.

A invariável de áreas e o contrato OpenAPI permanecem autoritativos no backend; mudanças são apenas de apresentação e fluxo de UI.

## Decision

### Áreas (apresentação)

- Resumo em cards: área total, agricultável, vegetação (com % do total quando calculável).
- Derivados **somente para display**: `usedArea`, `remainingArea` (“Não classificado” se > 0), barra de progresso de uso.
- Aritmética decimal exata no frontend (`decimal-area`), sem `Number`/`float` como autoridade.
- Formulário de fazenda: validação em tempo real da soma; mensagem clara de excesso; submit desabilitado enquanto inválido. Backend `INVALID_FARM_AREAS` continua final.

### Safras e culturas

- Cards compactos de safra; rótulo de exibição sem prefixo redundante “Safra ” (seção já se chama Safras).
- Ordenação client-side da mais recente para a mais antiga (ano extraído do rótulo quando possível).
- Culturas como chips **somente leitura** no estado normal (sem ×).
- Ações da safra em menu overflow (`⋮`): Editar safra, Adicionar cultura, Excluir safra.
- Remoção de cultura **apenas no modo de edição** do card.
- Adicionar cultura via **modal** (`AddCropDialog`), no padrão de `HarvestFormDialog` — não mais input permanente no card.
- CTA de seção: **+ Nova safra**.

## Consequences

- Hierarquia visual mais clara; menos ações competindo; menos exclusões acidentais de cultura.
- Spec de frontend, stories 3.3/3.4 e README alinhados a read/edit modes e modal de cultura.
- Testes RTL passam a cobrir menu, modal, modo de edição e resumo de áreas.
- Sem alteração de API, schema ou regras de domínio no backend.

## Alternatives considered

- Manter add/remove de cultura sempre inline: mais rápido de implementar, pior escaneabilidade e risco de remoção acidental.
- Drawer em vez de modal: projeto não tem padrão de drawer; modal já existe.
- Contar “Safra YYYY” no título do card: redundante com o heading da seção.
