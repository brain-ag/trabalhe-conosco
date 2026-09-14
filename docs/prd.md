# Brain Agriculture v2 Product Requirements Document (PRD)

## Goals and Background Context

### Goals

- Entregar uma aplicacao fullstack para cadastro e gestao de produtores rurais.
- Representar produtores, propriedades rurais, safras e culturas plantadas conforme o README do desafio.
- Validar documentos CPF/CNPJ e regras de area da propriedade.
- Exibir dashboard com totais e distribuicoes exigidas pelo desafio.
- Demonstrar qualidade tecnica por meio de codigo limpo, testabilidade, contratos de API, documentacao, logs e execucao via Docker.
- Desenvolver de forma incremental, com unidades pequenas, testaveis e rastreaveis.

### Background Context

O desafio Brain Agriculture v2 solicita uma aplicacao para gerenciar produtores rurais e suas propriedades, incluindo dados cadastrais, areas da fazenda, safras, culturas plantadas e dashboard consolidado. O README original e a fonte de verdade deste PRD; documentos de Analyst sao derivados e servem apenas como apoio de organizacao.

O projeto sera tratado como teste tecnico fullstack. O produto deve ser simples, demonstravel e bem documentado, evitando complexidade arquitetural nao solicitada. As preferencias tecnicas atuais orientam a implementacao futura, mas nao alteram os requisitos de negocio definidos no README.

### Change Log

| Date | Version | Description | Author |
| --- | --- | --- | --- |
| 2026-09-09 | 0.1 | PRD inicial criado a partir do README e artefatos de Analyst | Morgan |
| 2026-09-12 | 0.2 | DEC-004/005/014 resolvidos na UI; orientação geográfica e polish documentados | Delivery |
| 2026-09-12 | 0.3 | DEC-015: hierarquia UX no detalhe da fazenda (ADR-003) | Delivery |
| 2026-09-13 | 0.4 | DEC-006 resolvido (escala 2 casas); DEC-016 limites de texto (ADR-004) | Delivery |

## Product Vision

Construir uma aplicacao fullstack para que um usuario operacional cadastre produtores rurais, associe propriedades, registre safras e culturas plantadas, e visualize indicadores agregados em um dashboard.

## Technical Challenge Context

O teste avalia:

- Logica de programacao e orientacao a objetos.
- Interpretacao de requisitos de negocio e traducao para solucao tecnica.
- Boas praticas com foco em codigo limpo, testavel, manutenivel e observavel.
- Escalabilidade e confiabilidade ao lidar com grande volume de dados.
- Documentacao clara para integracao e manutencao.

## Scope

### In Scope

- CRUD de produtores rurais.
- Cadastro de CPF ou CNPJ do produtor.
- Validacao de CPF/CNPJ.
- Cadastro de nome do produtor.
- Associacao de produtor a zero ou mais propriedades rurais.
- Cadastro de nome da fazenda, cidade e estado.
- Cadastro de area total, area agricultavel e area de vegetacao em hectares.
- Validacao de area agricultavel + area de vegetacao contra area total.
- Registro de safras por fazenda.
- Registro de culturas plantadas associadas a safras.
- Suporte a multiplas culturas por fazenda/safra.
- Dashboard com total de fazendas, total de hectares e graficos de pizza por estado, cultura plantada e uso do solo.
- Backend REST, persistencia PostgreSQL, documentacao OpenAPI, logs e testes.
- Frontend React/TypeScript integrado ao backend, com gerenciamento de estado e testes.
- Docker para facilitar execucao e avaliacao local.

### Out of Scope

- Autenticacao e autorizacao.
- Multi-tenancy.
- Kafka, filas ou mensageria.
- Redis ou cache distribuido.
- CQRS.
- Event Sourcing.
- Microsservicos.
- Kubernetes.
- Importacao/exportacao de arquivos.
- Auditoria historica.
- Regras fiscais, ambientais ou geoespaciais.
- Deploy em nuvem como requisito obrigatorio; permanece bonus do desafio.
- Microfrontend como requisito obrigatorio; permanece opcional no desafio.

## Conceptual Domain Model

- Producer: pessoa produtora rural identificada por CPF ou CNPJ e nome.
- Farm: propriedade rural associada a um Producer, com nome, cidade, estado e areas em hectares.
- Harvest: safra relacionada a uma Farm.
- Crop: cultura plantada associada a uma Harvest de uma Farm.

Relacionamento conceitual: Producer -> Farm -> Harvest -> Crop.

Este PRD nao define tabelas, chaves estrangeiras, indices, migrations, schema Prisma ou detalhes fisicos de banco. A modelagem tecnica definitiva pertence ao Architect/Data Engineer.

## Functional Requirements

- FR-001: O sistema deve permitir cadastrar produtores rurais. Origem: README obrigatorio.
- FR-002: O sistema deve permitir editar produtores rurais. Origem: README obrigatorio.
- FR-003: O sistema deve permitir excluir produtores rurais. Origem: README obrigatorio.
- FR-004: O sistema deve registrar CPF ou CNPJ do produtor. Origem: README obrigatorio.
- FR-005: O sistema deve validar CPF ou CNPJ fornecido pelo usuario. Origem: README obrigatorio.
- FR-006: O sistema deve registrar nome do produtor. Origem: README obrigatorio.
- FR-007: O sistema deve permitir que um produtor possua zero, uma ou mais propriedades rurais. Origem: README obrigatorio.
- FR-008: O sistema deve registrar nome da fazenda. Origem: README obrigatorio.
- FR-009: O sistema deve registrar cidade da fazenda. Origem: README obrigatorio.
- FR-010: O sistema deve registrar estado da fazenda. Origem: README obrigatorio.
- FR-011: O sistema deve registrar area total da fazenda em hectares. Origem: README obrigatorio.
- FR-012: O sistema deve registrar area agricultavel em hectares. Origem: README obrigatorio.
- FR-013: O sistema deve registrar area de vegetacao em hectares. Origem: README obrigatorio.
- FR-014: O sistema deve impedir que area agricultavel + area de vegetacao ultrapasse a area total da fazenda. Origem: README obrigatorio.
- FR-015: O sistema deve permitir que uma fazenda possua zero, uma ou mais safras. Origem: README obrigatorio.
- FR-016: O sistema deve registrar culturas plantadas associadas as respectivas safras. Origem: README obrigatorio.
- FR-017: O sistema deve permitir multiplas culturas por fazenda/safra. Origem: README obrigatorio.
- FR-018: O sistema deve exibir total de fazendas cadastradas no dashboard. Origem: README obrigatorio.
- FR-019: O sistema deve exibir total de hectares cadastrados no dashboard. Origem: README obrigatorio.
- FR-020: O sistema deve exibir distribuicao por estado em grafico de pizza. Origem: README obrigatorio.
- FR-021: O sistema deve exibir distribuicao por cultura plantada em grafico de pizza. Origem: README obrigatorio.
- FR-022: O sistema deve exibir distribuicao por uso do solo em grafico de pizza, considerando area agricultavel e area de vegetacao. Origem: README obrigatorio.
- FR-023: O frontend deve consumir o backend para compor uma solucao fullstack integrada. Origem: README obrigatorio para perfil fullstack.
- FR-024: A API deve expor recursos suficientes para atender os requisitos de negocio. Origem: README obrigatorio para backend.

## Business Rules

- BR-001: CPF e CNPJ sao alternativas de documento para identificacao do produtor.
- BR-002: CPF informado deve ser validado como CPF.
- BR-003: CNPJ informado deve ser validado como CNPJ.
- BR-004: Area agricultavel + area de vegetacao pode ser igual a area total.
- BR-005: Area agricultavel + area de vegetacao pode ser menor que a area total.
- BR-006: Area agricultavel + area de vegetacao nao pode ser maior que a area total.
- BR-007: Um produtor pode existir sem propriedades rurais.
- BR-008: Um produtor pode ter multiplas propriedades rurais.
- BR-009: Uma fazenda pode existir sem safras.
- BR-010: Uma safra pode existir sem culturas plantadas somente se esta decisao for confirmada; o README permite propriedade com zero culturas por safra, mas nao detalha a entidade safra isolada.
- BR-011: Uma fazenda/safra pode ter multiplas culturas plantadas.
- BR-012: O total de fazendas do dashboard corresponde a quantidade de propriedades rurais cadastradas.
- BR-013: O total de hectares do dashboard corresponde a soma das areas totais das fazendas cadastradas.

## Non Functional Requirements

- NFR-001: O codigo deve priorizar qualidade, legibilidade e manutencao. Origem: README obrigatorio.
- NFR-002: O design da solucao deve aplicar KISS e evitar complexidade nao necessaria. Origem: decisao proposta pelo usuario.
- NFR-003: O codigo deve aplicar SOLID quando agregar clareza e manutencao. Origem: README/conceitos sugeridos e decisao proposta pelo usuario.
- NFR-004: A solucao deve manter separacao de responsabilidades. Origem: README/conceitos sugeridos e decisao proposta.
- NFR-005: O backend deve ter arquitetura em camadas. Origem: README/conceitos sugeridos.
- NFR-006: O sistema deve tratar erros de validacao e negocio de forma clara. Origem: derivado dos requisitos de validacao.
- NFR-007: O sistema deve incluir validacoes para documentos, areas e campos obrigatorios do dominio. Origem: README obrigatorio.
- NFR-008: O backend deve incluir testes unitarios e integrados. Origem: README obrigatorio para backend.
- NFR-009: O frontend deve incluir testes unitarios com Jest e React Testing Library. Origem: README obrigatorio para frontend.
- NFR-010: O sistema deve incluir logs para observabilidade. Origem: README obrigatorio para backend.
- NFR-011: A solucao deve incluir README claro para setup, execucao, testes e avaliacao. Origem: README obrigatorio.
- NFR-012: A solucao deve incluir especificacao OpenAPI. Origem: README obrigatorio.
- NFR-013: A aplicacao deve ser distribuivel/executavel via Docker. Origem: README obrigatorio para backend.
- NFR-014: A persistencia deve usar PostgreSQL. Origem: README obrigatorio para backend.
- NFR-015: O projeto deve facilitar avaliacao local por outra pessoa desenvolvedora. Origem: README/documentacao.
- NFR-016: O sistema deve considerar escalabilidade e confiabilidade sem metas numericas inventadas. Origem: README obrigatorio.
- NFR-017: O contrato entre frontend e backend deve ser claro e rastreavel. Origem: README/API Contracts.

## Explicit Technical Requirements

- TR-001: Backend deve expor API REST. Origem: README obrigatorio para backend.
- TR-002: Backend deve usar Docker para distribuicao/execucao. Origem: README obrigatorio para backend.
- TR-003: Backend deve usar PostgreSQL. Origem: README obrigatorio para backend.
- TR-004: Backend deve usar ORM. Origem: README obrigatorio para backend.
- TR-005: Backend Node deve usar TypeScript. Origem: README obrigatorio para backend Node.
- TR-006: Backend Node deve usar NestJS ou AdonisJS. Origem: README obrigatorio para backend Node.
- TR-007: Frontend deve usar TypeScript. Origem: README obrigatorio para frontend.
- TR-008: Frontend deve usar ReactJS. Origem: README obrigatorio para frontend.
- TR-009: Frontend deve usar Redux; Context API e apenas alternativa ou complemento opcional. Origem: README obrigatorio/opcional.
- TR-010: Frontend deve usar Jest e React Testing Library para testes unitarios. Origem: README obrigatorio para frontend.
- TR-011: Frontend deve estruturar componentes com atomic design patterns. Origem: README obrigatorio para frontend.
- TR-012: Frontend deve usar CSS-in-JS, como Styled Components ou Emotion. Origem: README obrigatorio para frontend.

## Adopted Technical Preferences

As escolhas abaixo sao preferencias atuais do projeto. Elas orientam o Architect, mas nao sao requisitos de negocio.

- TP-001: Backend com TypeScript, Node.js e NestJS. Origem: preferencia tecnica do projeto.
- TP-002: PostgreSQL como banco relacional. Origem: README obrigatorio e preferencia tecnica.
- TP-003: Prisma como ORM. Origem: preferencia tecnica do projeto.
- TP-004: API REST com OpenAPI/Swagger. Origem: README obrigatorio e preferencia tecnica.
- TP-005: Docker para execucao local. Origem: README obrigatorio e preferencia tecnica.
- TP-006: Logs estruturados. Origem: preferencia tecnica alinhada ao requisito de logs.
- TP-007: Frontend com React, TypeScript e Redux Toolkit. Origem: README obrigatorio e preferencia tecnica.
- TP-008: Testes com Jest e React Testing Library no frontend. Origem: README obrigatorio e preferencia tecnica.
- TP-009: Atomic Design quando fizer sentido para o tamanho do teste. Origem: README obrigatorio com recorte pragmatico.
- TP-010: CSS-in-JS conforme solicitado pelo desafio. Origem: README obrigatorio.

## Dashboard and Expected Metrics

- Total de fazendas cadastradas: quantidade de propriedades rurais registradas.
- Total de hectares cadastrados: soma da area total das propriedades rurais registradas.
- Distribuicao por estado: agrupamento das fazendas por estado.
- Distribuicao por cultura plantada: agrupamento das culturas registradas nas safras.
- Distribuicao por uso do solo: soma de area agricultavel e soma de area de vegetacao.

O dashboard deve lidar com base vazia sem erro visual ou tecnico. O README nao especifica filtros, periodo, drill-down, exportacao ou atualizacao em tempo real; estes itens permanecem fora do escopo ate decisao explicita.

## Acceptance Criteria

- AC-001: Dado um CPF valido, quando o usuario cadastra um produtor, entao o produtor e aceito.
- AC-002: Dado um CNPJ valido, quando o usuario cadastra um produtor, entao o produtor e aceito.
- AC-003: Dado um CPF invalido, quando o usuario tenta cadastrar ou editar um produtor, entao a operacao e rejeitada com erro claro.
- AC-004: Dado um CNPJ invalido, quando o usuario tenta cadastrar ou editar um produtor, entao a operacao e rejeitada com erro claro.
- AC-005: Dado um produtor existente, quando o usuario altera seus dados validos, entao os dados sao atualizados.
- AC-006: Dado um produtor existente, quando o usuario solicita exclusao, entao o sistema executa a exclusao conforme regra definida para dados associados.
- AC-007: Dado um produtor sem propriedades, quando ele e consultado ou exibido, entao o sistema o trata como estado valido.
- AC-008: Dado um produtor, quando o usuario cadastra multiplas propriedades validas, entao todas permanecem associadas ao mesmo produtor.
- AC-009: Dada uma fazenda com area agricultavel + vegetacao igual a area total, quando salva, entao a fazenda e aceita.
- AC-010: Dada uma fazenda com area agricultavel + vegetacao menor que area total, quando salva, entao a fazenda e aceita.
- AC-011: Dada uma fazenda com area agricultavel + vegetacao maior que area total, quando salva, entao a operacao e rejeitada.
- AC-012: Dada uma fazenda com areas negativas ou valores invalidos, quando salva, entao a operacao e rejeitada.
- AC-013: Dada uma fazenda sem safras, quando consultada ou exibida, entao o sistema a trata como estado valido.
- AC-014: Dada uma fazenda, quando o usuario registra multiplas safras, entao as safras ficam associadas a fazenda.
- AC-015: Dada uma safra, quando o usuario registra multiplas culturas, entao as culturas ficam associadas a safra correta.
- AC-016: Dada uma mesma cultura em safras diferentes, quando exibida ou agregada, entao o sistema preserva a relacao com cada safra.
- AC-017: Dado o dashboard sem dados, quando acessado, entao mostra totais zerados e graficos em estado vazio ou equivalente.
- AC-018: Dado o dashboard com fazendas em multiplos estados, quando acessado, entao mostra a distribuicao por estado.
- AC-019: Dado o dashboard com multiplas culturas, quando acessado, entao mostra a distribuicao por cultura plantada.
- AC-020: Dado o dashboard com areas cadastradas, quando acessado, entao mostra a distribuicao por uso do solo entre area agricultavel e vegetacao.
- AC-021: Dado o contrato REST, quando avaliado, entao a especificacao OpenAPI descreve os recursos necessarios para o escopo.
- AC-022: Dado o ambiente local, quando a documentacao e seguida, entao a aplicacao pode ser executada via Docker.
- AC-023: Dado o projeto final, quando os comandos de qualidade sao executados, entao lint, typecheck e testes devem passar conforme scripts disponiveis.

## Edge Cases

- CPF invalido.
- CNPJ invalido.
- CPF/CNPJ duplicado: decisao pendente; proposta de produto e tratar documento normalizado como identidade unica do produtor.
- Produtor sem propriedades.
- Fazenda sem safras.
- Safra sem culturas: decisao pendente sobre permitir safra vazia como entidade independente.
- Area agricultavel + vegetacao igual a area total.
- Area agricultavel + vegetacao menor que area total.
- Area agricultavel + vegetacao maior que area total.
- Areas negativas, ausentes, nao numericas ou com formato invalido.
- Multiplas propriedades para o mesmo produtor.
- Multiplas safras para uma propriedade.
- Multiplas culturas em uma safra.
- Mesma cultura aparecendo em safras diferentes.
- Dashboard sem dados.
- Dashboard com produtores/fazendas de multiplos estados e culturas.

## Ambiguities and Pending Decisions

- DEC-001: Definir se CPF/CNPJ deve ser unico por produtor. Proposta: sim, por identidade cadastral; origem: decisao proposta, nao README explicito. **Resolvido na arquitetura:** documento normalizado unico.
- DEC-002: Definir se produtor pode ter exatamente um documento ou se CPF e CNPJ poderiam coexistir. Proposta: exatamente um documento. **Resolvido na arquitetura.**
- DEC-003: Definir se CPF/CNPJ sera armazenado/aceito com ou sem pontuacao. **Resolvido na arquitetura:** API aceita digitos ou mascara; banco armazena digitos.
- DEC-004: Definir se estado usa UF, nome completo ou ambos. **Resolvido (UI):** frontend usa select com 27 UFs; API/persistencia continuam `state` texto (sigla). Ver ADR-001.
- DEC-005: Definir se cidade/estado sao campos livres ou normalizados. **Resolvido (camadas):** API/banco texto livre com trim; UI oferece UF + autocomplete IBGE (fallback manual). Ver ADR-001.
- DEC-006: Definir precisao decimal das areas. Origem: ambiguidade do README. **Resolvido:** entrada/contrato com no maximo 2 casas fracionarias; persistencia `NUMERIC` sem typmod. Ver ADR-004.
- DEC-007: Definir se area total deve ser maior que zero. **Resolvido:** zero aceito; negativos rejeitados.
- DEC-008: Definir se uma safra vazia pode ser criada sem culturas. **Resolvido:** sim.
- DEC-009: Definir se a mesma cultura pode repetir na mesma fazenda/safra. **Resolvido:** nao na mesma safra.
- DEC-010: Definir se culturas sao catalogo fechado ou texto livre. **Resolvido:** catalogo aberto sob demanda.
- DEC-011: Definir comportamento ao excluir produtor com propriedades, safras e culturas associadas. **Resolvido:** exclusao destrutiva transacional.
- DEC-012: Definir necessidade de paginacao/ordenacao/filtros nas telas de listagem. **Resolvido:** paginacao em produtores; sem filtros obrigatorios.
- DEC-013: Definir biblioteca de graficos no frontend. **Resolvido:** Recharts.
- DEC-014: Definir padrao visual e responsividade minima. **Resolvido (UX):** tokens `#185839` / `#5fbd92`, breadcrumbs, icones de acao, capa no detalhe do produtor, assistencia de areas; breakpoints mobile/tablet/desktop da front-end-spec. Ver ADR-002.
- DEC-015: Definir hierarquia visual e interacao no detalhe da fazenda (areas vs safras vs culturas). **Resolvido (UX):** resumo de areas com uso/restante; safras compactas com menu; cultura via modal; remocao so em edicao. Ver ADR-003.
- DEC-016: Definir limites de comprimento para textos livres e documento. **Resolvido:** nomes/cidade/safra/cultura ate 120 caracteres; `state` ate 2; documento (mascara) ate 18. Ver ADR-004.

## Risks

- RISK-001: Escopo fullstack pode ficar grande para um teste tecnico se as entregas nao forem pequenas e sequenciais.
- RISK-002: Modelagem conceitual ruim pode dificultar CRUD, relacionamentos e dashboard.
- RISK-003: Validacao incorreta de CPF/CNPJ compromete requisito central.
- RISK-004: Ambiguidade sobre duplicidade de CPF/CNPJ pode gerar dados inconsistentes.
- RISK-005: Exclusao de produtor sem regra clara pode causar perda inesperada ou dados orfaos.
- RISK-006: Agregacoes do dashboard podem divergir dos dados se nao houver testes sobre cenarios variados.
- RISK-007: Base vazia pode quebrar graficos se nao for tratada.
- RISK-008: Contrato OpenAPI tardio pode dificultar integracao frontend/backend.
- RISK-009: Dockerizacao pode atrasar se misturada com escopo funcional sem sequenciamento.

## Incremental Delivery Strategy

- Entregar funcionalidades em unidades logicas pequenas.
- Evitar uma implementacao monolitica feita em uma unica etapa.
- Garantir que cada incremento seja testavel e validavel isoladamente.
- Usar historico Git para demonstrar evolucao incremental.
- Utilizar Conventional Commits.
- Evitar commits gigantes contendo toda a aplicacao.
- Nao misturar alteracoes nao relacionadas no mesmo commit.
- Nenhuma automacao deve realizar push sem autorizacao explicita.

A decomposicao detalhada em epicos, stories e ordem de implementacao sera responsabilidade de SM/PO em etapa posterior.

## Product Definition of Done

- Requisitos funcionais obrigatorios do README implementados.
- Regras de CPF/CNPJ e areas validadas.
- Dashboard apresenta totais e distribuicoes exigidas.
- Frontend e backend integrados.
- API REST documentada com OpenAPI.
- Testes backend e frontend disponiveis e executaveis.
- Logs incluidos no backend.
- Projeto executavel via Docker.
- README final explica setup, execucao, testes e documentacao da API.
- Quality gates do projeto passam quando houver implementacao: lint, typecheck, testes e build.
- Nenhum item fora de escopo foi implementado como requisito obrigatorio sem decisao explicita.

## Traceability to README

| Item | Origem | Classificacao |
| --- | --- | --- |
| CRUD de produtores rurais | Requisitos de negocio item 1 | Obrigatorio pelo README |
| CPF ou CNPJ | Dados do cadastro | Obrigatorio pelo README |
| Validacao de CPF/CNPJ | Requisitos de negocio item 2 | Obrigatorio pelo README |
| Nome do produtor | Dados do cadastro | Obrigatorio pelo README |
| Produtor com zero ou mais propriedades | Requisitos de negocio item 5 | Obrigatorio pelo README |
| Nome da fazenda, cidade e estado | Dados do cadastro | Obrigatorio pelo README |
| Areas em hectares | Dados do cadastro | Obrigatorio pelo README |
| Soma de areas nao ultrapassar total | Requisitos de negocio item 3 | Obrigatorio pelo README |
| Culturas por fazenda/safra | Requisitos de negocio itens 4 e 6 | Obrigatorio pelo README |
| Dashboard com totais e pizzas | Requisitos de negocio item 7 | Obrigatorio pelo README |
| API REST | Secao backend | Obrigatorio para backend |
| PostgreSQL | Secao backend | Obrigatorio para backend |
| ORM | Secao backend | Obrigatorio para backend |
| Docker | Secao backend | Obrigatorio para backend |
| Logs | Secao backend | Obrigatorio para backend |
| TypeScript backend Node | Secao backend Node | Obrigatorio para backend Node |
| NestJS | Secao backend Node | Preferencia do projeto dentro de opcoes do README |
| React e TypeScript | Secao frontend | Obrigatorio para frontend |
| Redux Toolkit | Preferencia do projeto baseada em Redux do README | Preferencia tecnica |
| CSS-in-JS | Secao frontend | Obrigatorio para frontend |
| Atomic Design | Secao frontend | Obrigatorio para frontend |
| Microfrontend | Secao frontend | Opcional |
| Deploy em nuvem | Secao bonus | Opcional/bonus |
| Autenticacao/autorizacao | Nao citado | Fora de escopo |
| Kafka, Redis, CQRS, Event Sourcing, Kubernetes | Nao citados | Fora de escopo |

## Next Steps

### UX Expert Prompt

Usar este PRD para definir objetivos de UI para CRUD de produtores/propriedades/safras/culturas e dashboard, mantendo escopo simples e adequado a teste tecnico.

### Architect Prompt

Usar este PRD para definir arquitetura fullstack simples com NestJS, PostgreSQL, Prisma, React, Redux Toolkit, OpenAPI, Docker, logs e testes, sem adicionar complexidade fora do escopo.

