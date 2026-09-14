# Brain Agriculture v2 UI/UX Specification

**Version:** 1.3.0
**Last Updated:** 2026-09-13
**Status:** Approved for Stories + post-MVP UX refinements (input constraints)
**Author:** Uma (@ux-design-expert) / Delivery polish

---

## Introduction

This document defines the UX goals, information architecture, user flows, screen inventory, responsive behavior, accessibility expectations, minimum design system, and frontend testability guidance for Brain Agriculture v2.

It is a specification for future frontend stories and implementation. It does not implement React, create stories, change API contracts, or introduce features beyond the README, PRD, approved architecture, and data persistence gate.

Authority order applied:

1. `README.md` is the challenge source of truth.
2. `docs/prd.md` formalizes product requirements.
3. `docs/architecture.md` defines approved architecture and API contract.
4. `docs/planning/data-persistence-gate.md` defines approved persistence gates.
5. `docs/brief.md` and `docs/requirements/brain-agriculture-v2-analysis.md` are derived support artifacts.

## Overall UX Goals and Principles

### Target User Personas

**Operational user:** Maintains producers, farms, harvests, and planted crops. Needs clear forms, safe destructive actions, and fast understanding of relationships.

**Technical evaluator:** Reviews whether the application satisfies the challenge, is easy to run, and demonstrates clean decisions. Needs visible flows, predictable behavior, and testable states.

**API/contract consumer:** Uses the OpenAPI/REST contract or inspects network behavior. Needs UI behavior to match API resources without hidden client-only rules.

### Usability Goals

- A user can understand the current data hierarchy without training: producer -> farms -> harvests -> crops.
- A user can create a producer, add a farm, add a harvest, and associate crops through visible, contextual actions.
- Destructive actions are explicit and communicate affected descendants before submission.
- Form errors are close to the affected fields and API errors remain understandable.
- Dashboard is useful with populated data and stable with empty data.
- The interface remains usable on desktop, tablet, and mobile without horizontal page scrolling.

### Design Principles

1. **Operational clarity first** - Prioritize readable data, clear hierarchy, and direct actions over decorative layout.
2. **Backend remains authoritative** - Frontend may guide and prevalidate, but final business rule feedback comes from the API.
3. **Progressive context** - Show farms inside producer context and harvests/crops inside farm context instead of creating unnecessary global management screens.
4. **Safe destructive flows** - Deletes require confirmation and explain descendant removal.
5. **Small reusable system** - Use Atomic Design only where reuse or test clarity pays off.

### Change Log

| Date | Version | Description | Author |
| --- | --- | --- | --- |
| 2026-09-10 | 1.0.0 | Initial UX/UI specification for frontend stories | Uma |
| 2026-09-12 | 1.1.0 | UF select, IBGE city combobox, area assist, brand tokens, icons, producer cover, breadcrumbs | Delivery |
| 2026-09-12 | 1.2.0 | Farm detail hierarchy (ADR-003) | Delivery |
| 2026-09-13 | 1.3.0 | Free-text maxLength 120; area scale ≤2 fraction digits; PT document errors (ADR-004) | Delivery |

## Information Architecture

### Site Map / Screen Inventory

```mermaid
graph TD
    A[App Shell] --> B[Dashboard]
    A --> C[Producers]
    C --> C1[New Producer]
    C --> C2[Producer Detail]
    C2 --> C3[Edit Producer]
    C2 --> C4[New Farm]
    C2 --> D[Farm Detail]
    D --> D1[Edit Farm]
    D --> D2[New Harvest]
    D --> D3[Edit Harvest Label]
    D --> D4[Harvest Edit Mode / Crop Modal]
    A --> E[Not Found]
```

### Route Model

Routes follow the architecture document:

| Route | Screen | Purpose |
| --- | --- | --- |
| `/` | DashboardPage | Show required dashboard totals and distributions. |
| `/producers` | ProducerListPage | List producers and provide create entry point. |
| `/producers/new` | ProducerFormPage | Create producer. |
| `/producers/:producerId` | ProducerDetailPage | Show producer data and farms. |
| `/producers/:producerId/edit` | ProducerFormPage | Edit producer. |
| `/producers/:producerId/farms/new` | FarmFormPage | Create farm in producer context. |
| `/farms/:farmId` | FarmDetailPage | Show farm data, harvests, and crops by harvest. |
| `/farms/:farmId/edit` | FarmFormPage | Edit farm. |
| `/farms/:farmId/harvests/new` | Harvest form contextual | Create harvest for farm. |
| `/harvests/:harvestId/edit` | Harvest form contextual | Edit harvest label. |
| `*` | NotFoundPage | Explain missing route and link back. |

### Navigation Structure

**Primary Navigation:** fixed app header or sidebar depending viewport with two destinations: Dashboard and Producers. No global navigation item for farms, harvests, or crops because they are contextual resources.

**Secondary Navigation:** contextual actions inside detail screens: edit current resource, create child resource, delete current resource, and return to parent/list.

**Breadcrumb Strategy:** use compact breadcrumbs on detail and form screens, styled with brand primary links (`#185839`) and secondary current page text:

```text
Produtores / Maria Souza / Fazenda Boa Vista
```

Component: `Breadcrumbs` molecule. On mobile, breadcrumbs wrap; keep all segments when space allows.

## User Flows

### View Dashboard

**User Goal:** Understand registered farms, hectares, states, crops, and land use.

**Entry Points:** Primary navigation Dashboard; default route `/`.

**Success Criteria:** Totals and three distributions are visible, accessible, and stable for empty or loaded data.

```mermaid
graph TD
    A[Open Dashboard] --> B{Loading?}
    B -->|Yes| C[Show skeleton layout]
    B -->|No| D{API error?}
    D -->|Yes| E[Show contextual error and retry]
    D -->|No| F{No data?}
    F -->|Yes| G[Show zero totals and empty chart panels]
    F -->|No| H[Show metric cards and charts]
```

**Edge Cases and Error Handling:**

- Empty dashboard shows total farms `0`, hectares `0`, and empty chart panels without artificial slices.
- Error state keeps page navigation available and provides retry.
- Values from API are strings for hectares and must be formatted only for display.

### Create or Edit Producer

**User Goal:** Save a producer with name and valid CPF/CNPJ.

**Entry Points:** Producers list action "New producer"; Producer detail action "Edit".

**Success Criteria:** Valid data saves; invalid document and duplicate document are clearly reported.

```mermaid
graph TD
    A[Open producer form] --> B[Fill name and document]
    B --> C{Client shape valid?}
    C -->|No| D[Show field errors]
    C -->|Yes| E[Submit to API]
    E --> F{API result}
    F -->|201/200| G[Show success and navigate]
    F -->|400 INVALID_DOCUMENT| H[Show document field error]
    F -->|409 DOCUMENT_ALREADY_EXISTS| I[Show duplicate document message]
    F -->|Other error| J[Show general error]
```

**Notes:** The UI may format the document for readability while editing, but submitted data follows the API contract. Do not add separate persisted document type fields.

### Delete Producer

**User Goal:** Remove a producer and its related data when intentionally confirmed.

**Entry Points:** Producer detail destructive action.

**Success Criteria:** User understands the delete is destructive; mutation runs only after confirmation; success returns to Producers list.

```mermaid
graph TD
    A[Click Delete producer] --> B[Open confirmation dialog]
    B --> C{Confirm?}
    C -->|Cancel| D[Close dialog, no request]
    C -->|Confirm| E[Submit DELETE]
    E --> F{API result}
    F -->|204| G[Return to producers with success feedback]
    F -->|404| H[Show not found and offer return]
    F -->|Error| I[Keep dialog/page context and show error]
```

**Notes:** Confirmation text must mention that farms, harvests, and crop associations under the producer will be removed by the backend transaction.

### Manage Farms for a Producer

**User Goal:** View a producer's farms and add, edit, or delete a farm.

**Entry Points:** Producer detail screen.

**Success Criteria:** Farms remain clearly tied to the producer; empty state offers "Add farm"; area feedback is understandable.

```mermaid
graph TD
    A[Open Producer Detail] --> B{Farms exist?}
    B -->|No| C[Show empty farms section with Add farm]
    B -->|Yes| D[Show farms list/cards]
    D --> E[Open Farm Detail]
    C --> F[New Farm Form]
    D --> G[Edit/Delete actions]
```

### Create or Edit Farm

**User Goal:** Save farm identity, location, and area values.

**Entry Points:** Producer detail "Add farm"; Farm detail "Edit".

**Success Criteria:** Required fields and decimal areas are validated; API area errors map to form feedback.

```mermaid
graph TD
    A[Open farm form] --> B[Select UF then city then areas]
    B --> C{Client format valid?}
    C -->|No| D[Show required/decimal/UF errors]
    C -->|Yes| E{Area sum appears invalid?}
    E -->|Yes| F[Show inline warning; submit still possible until backend rejects]
    E -->|No| G[Submit]
    F --> G
    G --> H{API result}
    H -->|201/200| I[Navigate to producer or farm detail]
    H -->|400 INVALID_FARM_AREAS| J[Show area group error]
    H -->|404 parent missing| K[Show not found context]
    H -->|Other error| L[Show general error]
```

**Notes:** Field order is **Name → State (UF) → City → areas**. City is disabled until UF is selected. City suggestions come from IBGE when online; free typing remains allowed. When exactly two area fields are filled, blur may auto-fill the third with exact decimal arithmetic. Backend `INVALID_FARM_AREAS` remains authoritative.

### Manage Harvests and Crops in Farm Context

**User Goal:** Register harvests for a farm and associate planted crops to each harvest.

**Entry Points:** Farm detail screen.

**Success Criteria:** Harvests are shown under the farm; crops are managed inside each harvest; duplicate crop association feedback is clear.

```mermaid
graph TD
    A[Open Farm Detail] --> B{Harvests exist?}
    B -->|No| C[Show empty harvests section with + Nova safra]
    B -->|Yes| D[Show compact harvest cards newest first]
    D --> E[Read mode: year label + crop chips no remove]
    E --> F[Overflow menu]
    F --> G[Edit harvest mode]
    G --> H[Removable chips + Add crop]
    F --> I[Add crop opens modal]
    I --> J{API result}
    J -->|201| K[Close modal and refresh chips]
    J -->|409| L[Show duplicate crop message in modal]
    J -->|400| M[Show crop name error in modal]
    G --> N[Remove crop association with confirm]
    F --> O[Delete harvest with confirm]
```

**Notes:** There is no global Crop catalog screen and no independent Crop CRUD. Crop names are free text within the harvest association flow. Removal of a crop association is available only while the harvest card is in edit mode (ADR-003). Add crop uses a contextual modal, not a permanent inline input.

## Key Screen Layouts and Low-Fidelity Wireframes

### App Shell

**Purpose:** Provide consistent navigation and content frame without hiding the primary workflow.

**Key Elements:**

- Product title "Brain Agriculture".
- Primary links: Dashboard, Producers.
- Main content landmark.
- Optional compact status/error toast region.

```text
+------------------------------------------------------+
| Brain Agriculture        Dashboard | Producers       |
+------------------------------------------------------+
| Breadcrumbs / Page title / Actions                   |
|                                                      |
| Main content                                          |
+------------------------------------------------------+
```

### DashboardPage

**Purpose:** Present required aggregate metrics.

**Key Elements:**

- Two metric cards: total farms, total hectares.
- Three chart panels: by state, by crop, by land use.
- Empty/loading/error states.

```text
+------------------------------------------------------+
| Dashboard                                             |
+-----------------------+------------------------------+
| Total farms (gradient)| Total hectares (gradient)    |
+-----------------------+------------------------------+
| Pie: By state         | Pie: By crop                 |
+-----------------------+------------------------------+
| Pie: Land use (full width on desktop)                |
+-----------------------+------------------------------+
```

### ProducerListPage

**Purpose:** Enable browsing producers and creating a new producer.

**Key Elements:**

- Page title and "New producer" action.
- Paginated table on desktop.
- Card/list rows on mobile.
- Empty state with create action.

```text
+------------------------------------------------------+
| Producers                              [New producer]|
+------------------------------------------------------+
| Name              Document            Actions        |
| Maria Souza       CPF ***.***.***-01   View Edit      |
| Agro LTDA         CNPJ **.***/****-22  View Edit      |
+------------------------------------------------------+
| Pagination                                           |
+------------------------------------------------------+
```

### ProducerFormPage

**Purpose:** Create or edit producer.

**Key Elements:**

- Name field.
- CPF/CNPJ field.
- Field errors and general API error.
- Save/cancel actions.

```text
+------------------------------------------------------+
| New Producer                                         |
| Name        [________________________]               |
| CPF/CNPJ    [________________________]               |
|              Error text when needed                  |
| [Cancel]                                  [Save]     |
+------------------------------------------------------+
```

### ProducerDetailPage

**Purpose:** Show producer and farms in a single context.

**Key Elements:**

- Producer summary.
- Edit/delete producer actions.
- Farms section with add action.
- Farm cards/table with navigation to farm detail.

```text
+------------------------------------------------------+
| Produtores / Maria Souza              [edit] [delete]|
| ######## green cover gradient ###################### |
| (MS) Maria Souza                                     |
|      CPF ***.***.***-01                              |
+------------------------------------------------------+
| Fazendas                               [Add farm]    |
| Fazenda Boa Vista  Campinas, SP  1200 ha          → |
| Fazenda Norte      Goiania, GO    860 ha          → |
+------------------------------------------------------+
```

Producer summary uses a social-style cover (`DetailHeroHeader` / equivalent): brand gradient (`#185839` → `#5fbd92`), avatar initials, name, document, and icon actions. Farm cards open via a right-aligned arrow control (`aria-label="Abrir"`).

### FarmFormPage

**Purpose:** Create or edit a farm under a producer.

**Key Elements:**

- Name, city, state.
- Total area, agricultural area, vegetation area as decimal strings.
- Area sum feedback.
- Save/cancel actions.

```text
+------------------------------------------------------+
| Nova fazenda (contexto do produtor)                  |
| Nome        [________________________]               |
| Estado      [UF select ______________]               |
| Cidade      [combobox IBGE __________]               |
| Total ha    [________]                              |
| Agric. ha   [________] Vegetation ha [________]     |
| Area feedback / auto-fill hint / API error           |
| [Cancelar]                                [Salvar]  |
+------------------------------------------------------+
```

### FarmDetailPage

**Purpose:** Show farm details, harvests, and crop associations with clear hierarchy (farm primary, harvests as temporal groups, crops secondary).

**Key Elements:**

- Farm hero header (name, city/state, producer link, edit/delete).
- Area summary cards: total, agricultural, vegetation, optional unclassified remainder; usage progress bar.
- Harvest section header with count and **+ Nova safra**.
- Compact harvest cards (display year/label without redundant “Safra ” prefix), crop count, read-only chips.
- Harvest overflow menu: edit harvest, add crop, delete harvest.
- Edit mode: removable chips + add-crop action; crop removal confirm remains.
- Add crop via modal (harvest context + crop name).

```text
+------------------------------------------------------+
| Produtores / Maria / Fazenda Boa Vista               |
| Fazenda Boa Vista                  [Edit] [Delete]   |
| Campinas, SP · Produtor: Maria                       |
+------------------------------------------------------+
| Áreas                                                |
| [Total 480,75 ha] [Agric 320,50 66,7%] [Veg …] …    |
| Uso registrado: 440,75 / 480,75 ha   91,7%  [====]  |
+------------------------------------------------------+
| Safras (2)                           [+ Nova safra]  |
| 2023                    2 culturas              ⋮    |
| [ Milho ] [ Algodão ]                                |
| 2022                    2 culturas              ⋮    |
| [ Soja ] [ Algodão ]                                 |
+------------------------------------------------------+
```

### Dialogs

Use modal dialogs for destructive confirmations and small contextual create/edit interactions when a full page would add unnecessary navigation. Producer and farm forms should be pages because they are primary resources with multiple fields. Harvest create/edit remains a contextual modal (label-only). **Crop association uses a contextual modal** opened from the harvest menu or edit mode (ADR-003); do not keep a permanent add-crop input inside every harvest card.

## Screen Inventory

| Screen | Type | Primary Actions | States |
| --- | --- | --- | --- |
| Dashboard | Page | Retry on error | Loading, empty, loaded, error |
| Producers list | Page | New, view, edit | Loading, empty, loaded, error, paginated |
| Producer form | Page | Save, cancel | Dirty, submitting, success, validation error, API error |
| Producer detail | Page | Edit, delete, add farm, open farm | Loading, empty farms, loaded, error, not found |
| Farm form | Page | Save, cancel | Dirty, area warning/error, submitting, success, API error |
| Farm detail | Page | Edit, delete, + Nova safra, harvest menu (edit/add crop/delete), crop remove in edit mode | Loading, empty harvests, empty crops, loaded, error, not found |
| Delete confirmation | Dialog | Confirm, cancel | Idle, submitting, API error |
| Harvest form | Dialog | Save, cancel | Required error, submitting, duplicate label conflict |
| Crop association | Dialog | Add, cancel | Required error, submitting, duplicate crop conflict |
| Harvest card edit mode | Inline state | Concluir, alterar rótulo, add crop, remove crop | Editing, removing |

## Loading, Empty, Error, and Success States

### Loading

- Initial page loading uses skeleton blocks matching final layout where possible.
- Small inline actions use button-level loading and disabled duplicate submission.
- Background refetch keeps current data visible and shows a subtle updating indicator.

### Empty

- Dashboard empty: totals `0`, charts replaced by empty panels with text and no fake slices.
- Producers empty: message that no producers are registered and one action to create.
- Farms empty: producer remains visible and farms section offers Add farm.
- Harvests empty: farm remains visible and harvests section offers Add harvest.
- Crops empty: harvest remains visible and crop area offers Add crop.

### Error

- Field validation errors render below fields.
- API field errors map to the closest field or field group.
- API resource errors appear near the relevant section.
- Unexpected errors show a general message and retry when the action is idempotent or safe.
- Not found states link back to the nearest stable parent: producers list or producer detail.

### Success

- Create producer: navigate to producer detail or producers list with success feedback.
- Edit producer: stay on or return to producer detail.
- Delete producer: return to producers list.
- Create/edit farm: navigate to producer detail or farm detail, preserving context.
- Create/edit harvest and add/remove crop: update the farm detail context in place.

## Forms and Validation

### General Form Rules

- Every visible input has a persistent label.
- Required fields are indicated in label text or adjacent hint, not color alone.
- Submit buttons are disabled only while submitting or when the form is clearly invalid by client checks.
- Cancel returns to the previous context without mutation.
- Unsaved-change prompts are optional and should not be added unless a story explicitly accepts that extra behavior.

### CPF/CNPJ

- Single input labeled "CPF or CNPJ".
- Accept digits or full known masks as approved by architecture.
- Display helper text: "Use CPF or CNPJ. Digits or standard mask are accepted."
- Client checks only shape/length/mask basics; backend returns final validation.
- `400 INVALID_DOCUMENT` maps to field error.
- `409 DOCUMENT_ALREADY_EXISTS` maps to a field-level or form-level conflict: "This document is already registered."
- Do not add a separate document type selector.

### Decimal Areas

- Inputs remain text inputs with decimal-oriented input mode.
- Labels: "Área total (ha)", "Área agricultável (ha)", "Área de vegetação (ha)".
- Accept strings like `0`, `1250`, `1250.50` (at most **2** fractional digits).
- Reject obvious invalid format client-side: empty, negative, comma decimals, scientific notation, `NaN`, `Infinity`, or more than 2 fractional digits (e.g. `200.2012`).
- When exactly two area fields are valid and one is empty, blur may auto-fill the empty field (exact decimal helpers).
- Show **live** area allocation feedback when the sum exceeds total; surface the message once (prefer `agriculturalArea` path); disable Save while invalid.
- Farm detail shows display-only usage: used/remaining hectares, percentages, and a simple progress bar (ADR-003).
- Dashboard hectare labels format API strings for display with at most 2 fraction digits (half-up), without `Number` authority (ADR-004).
- Backend `400 INVALID_FARM_AREAS` remains final and must be displayed.

### Free-text length

- Producer/farm names, city, harvest labels, crop names, and filter text inputs use `maxLength={120}` aligned with API DTOs (ADR-004).
- Document inputs (form and filters) use `maxLength={18}` for CPF/CNPJ masks.
- Client Zod mirrors the same ceilings; HTML `maxLength` is assistive, not authoritative.

### Document errors (PT-BR)

- Map `INVALID_DOCUMENT` and field details to short Portuguese messages (invalid CPF/CNPJ, format, length).
- Map blank producer name and `RESOURCE_NOT_FOUND` to Portuguese copy in the producer mapper.

### State and City

- **Estado:** required `<select>` with 27 Brazilian UFs (`AC`…`TO` + `DF`).
- **Cidade:** combobox (`CityCombobox`) enabled after UF; filters IBGE municipalities; free text allowed (≤ 120 chars); helper explains IBGE suggestions.
- Changing UF clears city to avoid inconsistent pairs.

### Harvests

- Harvest label is a simple required text field, example "Safra 2022".
- On farm detail, cards display the label without a leading “Safra ” prefix when present (section title already says Safras).
- List harvests newest-first when a year can be extracted from the label.
- Duplicate label conflict in the same farm shows a contextual message.
- Crop duplicate hint on the farm detail modal is short (“Esta cultura já está nesta safra.”) and does not echo the typed name; hide helper when a field error is already shown.
- No calendar picker or agricultural season model is introduced.
- Primary section CTA: **+ Nova safra**.

### Crops

- Crop association opens a modal with harvest context + crop name field (not a permanent inline input).
- Read mode shows chips without remove controls.
- Edit mode shows removable chips (`×`) and optional “+ Adicionar cultura”.
- Add action submits the crop name and lets backend create/reuse the catalog entry.
- Duplicate crop association shows a contextual `409` message in the modal.
- Crop remove buttons (edit mode only) are named with the crop, e.g. "Remover Soja de Safra 2021".
- No independent Crop catalog CRUD screen.

## Dashboard Specification

| Requirement | Component | Data | Empty Behavior | Accessibility |
| --- | --- | --- | --- | --- |
| Total farms | MetricCard | `totals.farms` | Show `0` | Card title and value as text. |
| Total hectares | MetricCard | `totals.hectares` | Show `0 ha` | Preserve string decimal formatting. |
| By state | PieChartPanel + value list | `farmsByState` | Empty panel | Legend and textual list with state/count. |
| By crop | PieChartPanel + value list | `crops` | Empty panel | Legend and textual list with crop/occurrences. |
| Land use | PieChartPanel + value list | `landUse` | Empty panel if both zero | Text labels for agricultural and vegetation hectares. |

Dashboard design rules:

- Do not add filters, date ranges, export, drill-down, cache controls, or new metrics.
- Do not derive farm/hectare totals from joined crop data; display only API response.
- Chart panels must not rely on color alone; include labels, legends, and values.
- On small screens, charts stack vertically and textual values remain visible.
- Recharts is used per architecture, but chart adapters should keep Recharts isolated from raw API DTOs.

## Responsiveness Strategy

### Breakpoints

Use three practical layout ranges:

| Range | Width | Target |
| --- | --- | --- |
| Mobile | `< 640px` | Phones and narrow browser windows |
| Tablet | `640px - 1023px` | Tablets and split-screen laptops |
| Desktop | `>= 1024px` | Standard desktop evaluation |

Avoid additional breakpoints unless a component demonstrably breaks.

### Adaptation Patterns

**Navigation:** desktop may use horizontal header or compact sidebar; tablet/mobile use header with simple collapsed menu if needed. Keep only Dashboard and Producers in primary nav.

**Tables:** producer table becomes a stacked list of row cards on mobile. Each card shows name, document, and action buttons. Avoid horizontal scrolling for core data.

**Forms:** desktop uses two-column grouping only where labels remain clear; mobile stacks all fields in one column. Action buttons become full-width or clearly separated touch targets.

**Cards and sections:** cards stack vertically on mobile; spacing decreases but headings remain readable. Do not nest visual cards inside larger decorative cards.

**Charts:** dashboard chart grid is two columns on desktop where room allows, one column on tablet/mobile. Textual summaries stay below or beside each chart depending available width.

**Dialogs:** destructive confirmation dialogs fit mobile width with focus trapped and primary/destructive actions visible without horizontal scroll.

## Accessibility Requirements

### Compliance Target

Practical WCAG AA-oriented implementation, proportional to the technical test. This is not a full formal WCAG audit.

### Key Requirements

**Visual:**

- Text and interactive controls meet AA contrast in normal states.
- Error/destructive color is paired with text and icons, not used alone.
- Focus indicators are visible against the background.
- Font sizes do not scale with viewport width; long labels wrap safely.

**Interaction:**

- All actions are reachable by keyboard.
- Dialogs trap focus, restore focus on close, and close by explicit cancel or Escape where safe.
- Delete confirmation default focus should be on cancel, not destructive confirm.
- Buttons have accessible names that include resource context when needed.
- Touch targets should be at least 44px high on mobile.

**Content and Semantics:**

- One `h1` per page and hierarchical headings for sections.
- Tables use proper table semantics on desktop; mobile cards preserve labels for values.
- Form inputs use `label`, `aria-describedby` for helper/error text, and `aria-invalid`.
- Loading state announces meaningful updates where practical.
- Chart panels include textual equivalent data lists.

## Minimal Design System

### Visual Direction

The UI should feel like a quiet operational SaaS tool for agricultural data management: clear, professional, calm, and efficient. Avoid marketing hero sections, decorative backgrounds, oversized typography, and visual clutter.

### Semantic Color Tokens

| Token | Example | Usage |
| --- | --- | --- |
| `color.background.canvas` | `#F7F8F5` | App background |
| `color.background.surface` | `#FFFFFF` | Cards, forms, panels |
| `color.text.primary` | `#1F2933` | Main text |
| `color.text.secondary` | `#52606D` | Metadata and helper text |
| `color.border.default` | `#D9E2EC` | Inputs, panels, dividers |
| `color.brand.primary` | `#185839` | Primary actions and active nav |
| `color.brand.accent` | `#5fbd92` | Secondary emphasis, cover gradient, focus |
| `color.success` | `#185839` | Success feedback |
| `color.warning` | `#B7791F` | Warnings |
| `color.danger` | `#C53030` | Destructive actions and errors |
| `color.focus` | `#5fbd92` | Focus outline |

Palette note: restrained green brand (`#185839` / `#5fbd92`) on neutral surfaces. Cover headers and metric cards may use brand gradients; avoid a one-hue green theme for the whole app.

### Typography

Use system fonts for speed and simplicity:

```text
font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
```

| Element | Size | Weight | Line Height |
| --- | --- | --- | --- |
| H1 | 28px | 700 | 36px |
| H2 | 22px | 700 | 30px |
| H3 | 18px | 600 | 26px |
| Body | 16px | 400 | 24px |
| Small | 14px | 400 | 20px |

### Spacing and Shape

| Token | Value | Usage |
| --- | --- | --- |
| `space.1` | 4px | Tight gaps |
| `space.2` | 8px | Field internals |
| `space.3` | 12px | Compact groups |
| `space.4` | 16px | Default component gap |
| `space.6` | 24px | Section gap |
| `space.8` | 32px | Page group gap |
| `radius.sm` | 12px | Inputs, tags |
| `radius.md` | 20px | Intermediate surfaces |
| `radius.lg` | 24px | Cards, panels |
| `radius.pill` | 999px | Icon buttons, chips |

### Core Components

| Component | Atomic Level | Purpose | Required States |
| --- | --- | --- | --- |
| Button | Atom | Primary, secondary, ghost, danger actions | default, hover, focus, disabled, loading |
| IconButton | Atom | Icon-only edit/delete/open/overflow with `aria-label` | default, hover, focus, disabled |
| Input | Atom | Text and decimal entry | default, focus, invalid, disabled |
| Select | Atom | UF and other constrained options | same as Input |
| FormField | Molecule | Label, input, helper, error | valid, invalid, required |
| Breadcrumbs | Molecule | Contextual trail with brand links | current page |
| ActionMenu | Molecule | Overflow (`⋮`) menu for harvest actions | open, closed, keyboard dismiss |
| CityCombobox | Molecule | IBGE-backed city suggestions | loading, empty UF, error fallback, open list |
| MetricCard | Molecule | Dashboard number and label | loading, loaded, optional gradient |
| EmptyState | Molecule | Empty collections and charts | with single relevant action where applicable |
| ErrorMessage | Molecule | Contextual API/form errors | inline, page, section |
| NotificationToast | Molecule | Form-level error/success feedback | error, status |
| PieChartPanel | Organism | Chart plus textual values | loading, empty, error, loaded |
| DetailHeroHeader / producer cover | Organism | Brand cover + identity for producer/farm detail | loaded |
| ProducerTable/List | Organism | Responsive producers overview | loading, empty, loaded, error |
| ProducerForm | Organism | Create/edit producer | dirty, submitting, validation, API error |
| FarmForm | Organism | Create/edit farm | UF/city assist, live area feedback, submitting, validation, API error |
| FarmAreaSummary | Feature component | Farm detail area cards + usage bar | loaded, remaining > 0 |
| HarvestList / FarmHarvestsSection | Organism | Harvests and nested crops | empty harvests, empty crops, loaded |
| HarvestCard | Feature component | Compact harvest read/edit modes | read, editing, menu open |
| CropChip | Feature component | Crop tag; optional remove in edit mode | read, removable |
| CropEditor | Feature component | Chips + edit-mode add/remove | read, editing, removing |
| AddCropDialog | Feature component | Modal crop association | open, submitting, duplicate conflict |
| ConfirmDialog | Organism | Destructive confirmation | open, submitting, error |

## Destructive Actions

| Action | Trigger Location | Confirmation Required | Message Must Include |
| --- | --- | --- | --- |
| Delete producer | Producer detail | Yes | Producer name and that farms, harvests, and crop associations under it will be removed. |
| Delete farm | Farm detail | Yes | Farm name and that harvests and crop associations under it will be removed. |
| Delete harvest | Farm detail harvest card | Yes or compact confirmation | Harvest label and that crop associations for that harvest will be removed. |
| Remove crop association | Harvest crop chip/list | Lightweight confirmation optional | Crop name and harvest context if confirmation is used. |

Use danger styling only for destructive submit actions. Cancel remains visually safer and first in keyboard order. The backend transaction and FK rules are the integrity controls; the UI confirmation is user protection.

## Testability Guidance

React Testing Library tests should focus on behavior and accessible UI, not implementation details or broad snapshots.

Required frontend test coverage by story should include:

- Dashboard loading, empty, error, and populated states.
- Metric cards and chart textual values for farms, hectares, states, crops, and land use.
- Producer list loading, empty, and populated states.
- Producer create/edit form required fields, invalid document shape, `400 INVALID_DOCUMENT`, and `409 DOCUMENT_ALREADY_EXISTS`.
- Producer delete confirmation: cancel does not call mutation; confirm calls mutation and navigates/updates.
- Farm form required fields, invalid decimal strings, area sum feedback / assist, backend `INVALID_FARM_AREAS`, UF before city, IBGE mock in tests.
- Producer detail empty farms and populated farms.
- Farm detail empty harvests, harvests with empty crops, and harvests with multiple crops.
- Harvest duplicate label conflict if exposed by API.
- Crop duplicate association conflict.
- Remove crop association behavior.
- Not found and general API error states.
- Keyboard-visible flows for dialogs and primary navigation.

Testing rules:

- Prefer queries by role, label, heading, button name, and visible text.
- Use `data-testid` only for chart internals when accessible text cannot target the behavior.
- Mock HTTP at the API boundary with DTOs matching OpenAPI; do not mock component internals.
- Avoid large snapshots. Small snapshots are acceptable only for stable serialized data adapters, not whole pages.

## Decisions and Trade-offs

| Decision | Classification | Rationale |
| --- | --- | --- |
| Dashboard and Producers are the only primary nav items | UX decision | Keeps navigation simple and aligns with contextual resource hierarchy. |
| Farms are managed from producer detail | UX decision | Makes ownership clear and avoids a global farm index not required by README. |
| Harvests and crops are managed inside farm detail | UX decision | Keeps the farm/safra/cultura relationship visible and avoids extra screens. |
| Crop association is modal + edit-mode remove, not permanent inline | Post-MVP UX decision (ADR-003) | Clearer hierarchy; prevents accidental crop removal in read mode. |
| Producer and farm forms are pages | UX decision | They contain enough fields and validation states to benefit from full-page focus. |
| Harvest form can be inline/dialog | UX decision | It is a short contextual label form; a full page would be unnecessary. |
| Charts include textual lists | Accessibility decision | Values remain understandable without color or chart interpretation. |
| No filters/search initially | Scope decision | README/PRD do not require filters; pagination exists only where architecture defines it. |
| UF select + IBGE city assist on farm form | Post-MVP UX decision (ADR-001) | Improves consistency without changing API contract; free-text city fallback remains. |
| Icon actions and producer cover header | Post-MVP UX decision (ADR-002) | Compact actions and stronger brand presence on detail screens. |
| Farm area summary + live allocation UX | Post-MVP UX decision (ADR-003) | Display-only usage/remaining; live invalid state disables save. |
| Area scale ≤2 fraction digits + free-text maxLength | Post-MVP UX/API decision (ADR-004) | Clearer forms; aligned API/UI ceilings without DB typmod. |
| Minimal design tokens only | Design system decision | Enough consistency for implementation without creating a large component library. |

## Ambiguities and Assumptions

| Ambiguity | Assumption for UX | Source |
| --- | --- | --- |
| State format not defined | UI uses required UF select (27 codes); API stores the selected sigla as text. | ADR-001 |
| City catalog not defined | UI suggests IBGE municipalities by UF; manual entry allowed. | ADR-001 |
| Crop distribution unit not defined | UI labels chart as crop occurrences, matching architecture. | Architecture decision. |
| Delete semantics not defined in README | UI communicates destructive aggregate delete approved by architecture/data gate. | Architecture + data gate. |
| Producer post-create destination not mandated | Prefer navigating to producer detail so the user can add farms. | UX flow decision. |
| Farm post-create destination not mandated | Prefer farm detail so the user can add harvests/crops. | UX flow decision. |
| Responsiveness target not formalized | Support mobile/tablet/desktop with three ranges and no extra breakpoints. | UX proportionality decision. |

## Requirements Traceability

| README/PRD Requirement | UX Coverage |
| --- | --- |
| CRUD producers | Producers list, producer form, producer detail, delete confirmation. |
| CPF/CNPJ validation | CPF/CNPJ field feedback, backend error mapping (PT-BR), duplicate conflict state. |
| Producer with zero or more farms | Producer detail farms section with empty and populated states. |
| Farm fields | Farm form and farm detail summary. |
| Area rule | Farm form live decimal validation (≤2 fraction digits), disabled save when exceeded, farm detail usage summary, backend `INVALID_FARM_AREAS` display (ADR-004). |
| Free-text length | Names/city/harvest/crop ≤ 120; document mask ≤ 18 (ADR-004). |
| Harvest registration | Farm detail harvest section, overflow menu, contextual harvest form dialog. |
| Multiple crops by farm/harvest | Read-only chips; add via modal; remove only in harvest edit mode. |
| Dashboard total farms | Metric card. |
| Dashboard total hectares | Metric card (display ≤2 fraction digits). |
| Dashboard by state | PieChartPanel with textual state list. |
| Dashboard by crop | PieChartPanel with textual crop occurrence list. |
| Dashboard land use | PieChartPanel with agricultural/vegetation hectares. |
| Frontend React/TypeScript | Spec assumes SPA under approved architecture; no code generated. |
| Redux/RTK Query | Loading/error/cache behavior aligns to API slice approach. |
| CSS-in-JS | Minimal token system intended for Emotion ThemeProvider. |
| Atomic Design | Component inventory classifies only useful reusable pieces. |
| Jest/RTL tests | Behavior-based testability guidance. |

## UX Readiness

Frontend UX is ready for SM/PO story creation with these constraints:

- Do not create frontend stories that require backend/API contract changes unless coordinated with Architect/PO.
- Do not add authentication, filters, import/export, maps, server-side geographic catalogs, audit history, or new dashboard metrics.
- Client-side UF select and IBGE city suggestions (ADR-001) are allowed as UX assist without changing the API contract.
- Farm detail hierarchy refinements (ADR-003) are presentation/interaction only; do not move area authority to the client.
- Preserve API authority for document, area, duplicate, and persistence conflict rules.
- Keep Atomic Design pragmatic and local to reusable components.
- Validate each story with observable loading, empty, error, and success states where applicable.

Recommended next agent: `@sm` or `@po` to create epics and stories. Use `@dev` only after stories are approved.

---

_Last Updated: 2026-09-12 | AIOS UX Design Expert + delivery polish (v1.2 farm detail hierarchy)_
