# ADR-005: Design System Selection — Civic Ledger

**Status:** Accepted  
**Date:** 2026-12-21  
**Context:** Phase 2 (Milestone 2A) — Design Concept Prototyping, Real-Browser Visual Inspection & System Selection

## Context

Prashikshan v1 suffered from generic SaaS card-grid templates across every role, emoji-based navigation icons, inconsistent spacing, low-contrast gradients, and fabricated dashboard metrics. Before implementing the v2 frontend shells and shared component library in Phase 3+, `SPEC.md` (§1.4) requires evaluating three visually distinct design concepts across **Landing**, **Student Workspace**, **Industry Recruitment Workspace**, and **Admin Console** at both desktop (`1440px`) and mobile (`360px`–`390px`) viewports, followed by documenting the selection rationale.

Interactive prototypes for all three concepts are mounted at `/design-concepts` (`frontend/src/features/design-concepts/`) with query-parameter routing (`?concept=<id>&surface=<surface>&standalone=1`), and verified screenshots are stored in `docs/design-concepts/`.

## Candidates Evaluated

1. **Concept 1 — Civic Ledger (`civic-ledger`)**
   - **Aesthetic & Tokens:** Crisp light-first institutional ledger (`#F7F8FA` canvas, `#FFFFFF` surfaces, `#182230` primary ink, `#475569`/`#64748B` secondary ink, `#2457D6` cobalt primary, `#E2E8F0` hairline borders, `#15803D` / `#B45309` / `#B91C1C` semantic states), `6px`–`8px` radii, zero drop shadows, `tabular-nums` alignment, and a bespoke geometric `Prashikshan` SVG emblem + wordmark.
   - **Role Layouts:** Editorial split + Verification Ledger Specimen (Landing); compact left rail + Career Action banner + split Opportunity Explorer (Student); horizontal top recruitment bar + hairline summary ledger + full-width Candidate Triage Queue (Industry); governance header + 2-pane Moderation Queue & Audit Trail (Admin).

2. **Concept 2 — Studio Monolith (`studio-monolith`)**
   - **Aesthetic & Tokens:** Anchored `#0F172A` structural navigation frames paired with `#F8FAFC` / `#FFFFFF` work surfaces, sharp `6px` geometry, `-0.025em` `Plus Jakarta Sans` display headings, and `#2563EB` electric cobalt focus states.
   - **Role Layouts:** Dark masthead + interactive Server-Graded Assessment Specimen (Landing); dark left rail + roadmap/application workbench (Student); top-tab wide canvas + Candidate Evaluation Desk (Industry); dark governance masthead + table + collapsible Audit Inspector (Admin).

3. **Concept 3 — Warm Atelier (`warm-atelier`)**
   - **Aesthetic & Tokens:** Tactile warm stone `#F6F5F1` canvas, `#FFFFFF` sheets, `#1E242B` ink, `#525C66` secondary ink, deep mineral teal `#0F766E` + amber `#B45309` accents, `#E5E2DC` warm borders, and `10px`–`12px` radii.
   - **Role Layouts:** Editorial Readiness Dossier preview (Landing); vertical Readiness Timeline + opportunity list (Student); split-desk role switcher & applicant cards (Industry); checklist-driven governance queue (Admin).

## Evaluation Matrix

| Criterion | Concept 1: Civic Ledger | Concept 2: Studio Monolith | Concept 3: Warm Atelier |
| --- | --- | --- | --- |
| **Brand Distinctiveness** | High — institutional talent ledger with geometric emblem, hairline rules, and live verification specimen | High — developer workstation aesthetic, though heavy `#0F172A` framing skews toward IDE tooling | Moderate-High — calm editorial tone, less distinctive for high-throughput hiring/admin tasks |
| **Role-Specific Layout Fit** | **Strongest** — cleanly differentiates Student exploration, Industry bulk triage, and Admin audit queues without visual clutter | Strong on Student/Industry split views; darker chrome adds visual weight to dense Admin tables | Strong for Student journey timeline; card-per-row pattern is less compact for Industry/Admin triage |
| **WCAG 2.2 AA Contrast & Legibility** | **Pass** — `#182230` (`>14.7:1`), `#475569` (`>6.6:1`), `#2457D6` on white (`5.93:1`), explicit `:focus-visible`, native `<dialog>` drawers | Pass — requires careful dark/light surface contrast checks across nested panels | Pass — `#0F766E` (`5.47:1`) and `#525C66` (`>6.6:1`) meet AA cleanly |
| **Mobile Ergonomics (`360px`–`1440px`)** | **Pass** — verified `0` horizontal overflow at `1440px`, `390px`, and `360px`; `@container` stacked tables prevent clipped actions | Pass — verified `0` horizontal overflow across all tested viewports | Pass — verified `0` horizontal overflow across all tested viewports |
| **Semantic Token Alignment (`SPEC.md` §1.4)** | **Exact 1:1 alignment** with `#F7F8FA`, `#FFFFFF`, `#182230`, `#64748B`, `#2457D6`, `#E2E8F0`, `#15803D`, `#B45309`, `#B91C1C` | Requires dark-frame token extensions (`#0F172A`) beyond the light-first baseline | Diverges to warm stone `#F6F5F1` and teal `#0F766E` |

## Real-Browser Verification Summary

- Executed Playwright headless Chromium audit (`frontend/e2e/capture-concepts.mjs`) against `vite preview`:
  - **39 / 39 layout checks passed** (`3 concepts × 4 surfaces × 3 viewports [1440px, 390px, 360px]` plus `/design-concepts` switcher at all 3 viewports).
  - **0 console errors**, **0 uncaught page errors**, **1 `<h1>` per surface**, and **`scrollWidth === innerWidth`** across every tested combination.
  - Visual inspection of rendered PNGs in `docs/design-concepts/` caught and resolved mobile table action clipping via container-query stacked rows (`@container (width < 600px)` per `modern-web-guidance` `responsive-table`), eliminated nested card borders in `Studio Monolith`, and confirmed clean mobile `<dialog>` drawer navigation.
- Executed `npm run scan:legacy --prefix frontend` (`modern-web-guidance@1.0.5 legacy-scan src --json`): **0 legacy findings** across 40 scanned files.

## Decision

Adopt **Concept 1 — Civic Ledger** as the canonical Prashikshan v2 design system for Phase 3+ implementation:

1. **Design Tokens & Typography:** Standardize `frontend/src/index.css` and `frontend/src/lib/tokens.js` on Civic Ledger's exact palette (`#F7F8FA`, `#FFFFFF`, `#182230`, `#475569`/`#64748B`, `#2457D6`, `#E2E8F0`, `#15803D`, `#B45309`, `#B91C1C`), pairing `Plus Jakarta Sans` (`-0.025em` tracking) for display headings with `Inter` (`tabular-nums` for scores, stipends, dates, and counts) for body and tables.
2. **Role-Differentiated Shells:** Implement `PublicLayout`, `StudentShell` (left rail + native `<dialog>` mobile drawer), `IndustryShell` (horizontal recruitment masthead + full-width pipeline workbench), and `AdminShell` (governance header + 2-pane moderation & audit trail).
3. **Selective Cross-Concept Enhancements:** Retain Civic Ledger's restrained light-first frame globally while adopting Warm Atelier's vertical milestone progression cues inside the Student Learning Roadmap runner and Studio Monolith's unambiguous rubric-clarity patterns inside the server-graded Assessment Runner.
4. **Modern Web Platform Primitives:** All modals and mobile navigation drawers use native `<dialog>` (`showModal()`, `overscroll-behavior: contain`), data tables use `.table-scroll-region` with `@container (width < 600px)` stacked responsive layouts, and motion opts in via `@media (prefers-reduced-motion: no-preference)`.

## Consequences

- **Positive:** Phase 3 shared UI primitives (`Button`, `Input`, `Select`, `Badge`, `Card`, `Dialog`, `Table`, `EmptyState`, `Skeleton`, `Toast`, `Pagination`) can be built once against a single, verified, AA-compliant token contract.
- **Positive:** Distinct role shells eliminate the generic identical-card dashboard problem while keeping mobile usability and zero horizontal overflow guaranteed by automated Playwright gates.
- **Trade-off:** Container-query stacked tables require maintaining `data-label` attributes on table cells (`<td>`), enforced in shared `Table` primitives.
