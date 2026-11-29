---
name: Belopets
description: Design system of the Belopets web app — a fintech PWA where pet-agents care for your Belo wallet. Dark-first, with a light theme. Real fintech layout, one accent, one fixed color per pet, zero AI slop.
version: alpha
colors:
  primary: "#75F5C1"
  primary-hover: "#5EEBB0"
  primary-foreground: "#0B0B0B"
  secondary: "#2A2A2A"
  secondary-foreground: "#FFFFFF"
  tertiary: "#6E6E6E"
  neutral: "#181818"
  surface: "#232323"
  on-surface: "#FFFFFF"
  muted: "#A0A0A0"
  border: "#2E2E2E"
  tile: "#2A2A2A"
  brand: "#5D18D1"
  brand-dark: "#4A12B0"
  brand-foreground: "#FFFFFF"
  success: "#75F5C1"
  danger: "#FF3A44"
  warning: "#FFDA03"
  tether: "#26A17B"
  piggie: "#F472B6"
  piggie-dark: "#BE185D"
  spike: "#14B8A6"
  spike-light: "#2DD4BF"
  spike-dark: "#0F766E"
  taxie: "#FB923C"
  taxie-light: "#FDBA74"
  taxie-dark: "#EA580C"
  auditor: "#A78BFA"
  pulpi: "#0EA5E9"
  pulpi-light: "#38BDF8"
  pulpi-dark: "#0369A1"
typography:
  display:
    fontFamily: Inter
    fontSize: 3rem
    fontWeight: 700
    lineHeight: 1
  page-title:
    fontFamily: Inter
    fontSize: 1.875rem
    fontWeight: 700
    lineHeight: 2.25rem
  section:
    fontFamily: Inter
    fontSize: 1.25rem
    fontWeight: 600
    lineHeight: 1.75rem
  card-title:
    fontFamily: Inter
    fontSize: 1.125rem
    fontWeight: 700
    lineHeight: 1.5rem
  overline:
    fontFamily: Inter
    fontSize: 0.75rem
    fontWeight: 600
    lineHeight: 1rem
  body-md:
    fontFamily: Inter
    fontSize: 0.875rem
    fontWeight: 400
    lineHeight: 1.25rem
  amount:
    fontFamily: Inter
    fontSize: 1rem
    fontWeight: 700
rounded:
  sm: 7px
  md: 10px
  lg: 12px
  xl: 17px
  2xl: 22px
  3xl: 26px
  4xl: 31px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-foreground}"
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
    textColor: "{colors.primary-foreground}"
  button-secondary:
    backgroundColor: "{colors.secondary}"
    textColor: "{colors.secondary-foreground}"
  button-brand:
    backgroundColor: "{colors.brand}"
    textColor: "{colors.brand-foreground}"
  button-brand-hover:
    backgroundColor: "{colors.brand-dark}"
    textColor: "{colors.brand-foreground}"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
  chip:
    backgroundColor: "{colors.tile}"
    textColor: "{colors.on-surface}"
  app-background:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.on-surface}"
  divider:
    backgroundColor: "{colors.border}"
    textColor: "{colors.muted}"
  muted-text:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.muted}"
  success-badge:
    backgroundColor: "{colors.success}"
    textColor: "{colors.primary-foreground}"
  danger-button:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.danger}"
  warning-badge:
    backgroundColor: "{colors.warning}"
    textColor: "{colors.primary-foreground}"
  usdt-chip:
    backgroundColor: "{colors.tether}"
    textColor: "{colors.primary-foreground}"
  pet-tile-piggie:
    backgroundColor: "{colors.piggie}"
    textColor: "{colors.primary-foreground}"
  pet-tile-spike:
    backgroundColor: "{colors.spike}"
    textColor: "{colors.primary-foreground}"
  pet-tile-taxie:
    backgroundColor: "{colors.taxie}"
    textColor: "{colors.primary-foreground}"
  pet-tile-auditor:
    backgroundColor: "{colors.auditor}"
    textColor: "{colors.primary-foreground}"
  pet-tile-pulpi:
    backgroundColor: "{colors.pulpi}"
    textColor: "{colors.primary-foreground}"
  pet-swatch-piggie-dark:
    backgroundColor: "{colors.piggie-dark}"
    textColor: "{colors.on-surface}"
  pet-swatch-spike-light:
    backgroundColor: "{colors.spike-light}"
    textColor: "{colors.primary-foreground}"
  pet-swatch-spike-dark:
    backgroundColor: "{colors.spike-dark}"
    textColor: "{colors.on-surface}"
  pet-swatch-taxie-light:
    backgroundColor: "{colors.taxie-light}"
    textColor: "{colors.primary-foreground}"
  pet-swatch-taxie-dark:
    backgroundColor: "{colors.taxie-dark}"
    textColor: "{colors.primary-foreground}"
  pet-swatch-pulpi-light:
    backgroundColor: "{colors.pulpi-light}"
    textColor: "{colors.primary-foreground}"
  pet-swatch-pulpi-dark:
    backgroundColor: "{colors.pulpi-dark}"
    textColor: "{colors.on-surface}"
---

## Overview

Belopets is a responsive web app and PWA that lives inside the Belo wallet idea: a general agent, Belo Bot (called **Pulpi** in the chat), orchestrates pet-agents that each do one financial job. The UI must feel like a real fintech app, not a demo: dense real numbers, clear rules, and a confirmation step before anything moves money. The three locks are always visible: clear rules, human approval (nothing moves without the user's yes), and simple explanations.

The app has six screens: Cartera (`/`), Mis pets (`/pets`), Cajitas (`/cajitas`), Chat (`/chat`), Historial (`/historial`) and Configuración (`/configuracion`). The design system lives in `frontend/design-system/` (`tokens.css` is the source of truth, `tokens.ts` mirrors it for JS) and in `frontend/components/common/`. This file is the canonical human- and machine-readable description of that system. When in doubt, the code in `tokens.css` wins.

## Colors

The palette is dark-first with a single mint accent. The light theme keeps the same structure with a Belo green primary.

**Dark theme (default).** Background `#181818` (the Belo app background), cards `#232323`, tiles `#2A2A2A`, borders `#2E2E2E`. Text is white `#FFFFFF`, secondary text `#A0A0A0`, tertiary `#6E6E6E`. Primary is Belo mint `#75F5C1` (hover `#5EEBB0`, text on it `#0B0B0B`) and is used for the main CTA, links, active nav and positive amounts. Brand is Belo violet `#5D18D1` (dark `#4A12B0`) and is used only for Belo Bot / Pulpi, hero cards and illustrations. Status colors: success is mint, danger `#FF3A44`, warning `#FFDA03`. Tether green is `#26A17B`.

**Light theme.** Background `#F2F5F3`, cards white `#FFFFFF`, tiles `#E9EFEB`, borders `#D9E0DC`. Text `#0B0B0B`, secondary `#5B6660`, tertiary `#9AA5A0`. Primary becomes Belo green `#0E7A55` (hover `#0B6B4A`, text on it white) and success follows it. Brand violet, danger and warning stay the same. The theme is switched with `next-themes` (Claro/Oscuro in Configuración); `.dark` wins when present.

**One fixed color per pet — never change them.** Piggie (ahorro) pink `#F472B6` to `#BE185D`. Spike (presupuesto) teal `#14B8A6` (`#2DD4BF` to `#0F766E`). Taxie (impuestos) orange `#FB923C` (`#FDBA74` to `#EA580C`). Auditor (revisa todo) violet `#A78BFA`. Pulpi (contabilidad, read-only) blue `#0EA5E9` (`#38BDF8` to `#0369A1`). Pet gradients always go from the light tone (top-left) to the dark tone (bottom-right).

**Rules.** Never use the raw palette variables (`--neutral-*`, `--mint-*`, `--violet-*`, `--pet-*`) directly in components; always use the semantic tokens (`--background`, `--card`, `--primary`, `--brand`, `--color-piggie`, …). One accent only: mint in dark mode, Belo green in light mode. Violet is the brand color for Belo Bot, not a second accent.

## Typography

Inter, loaded with `next/font/google` as `--font-inter`. Use the type utilities from `tokens.css`, never ad-hoc font sizes: `text-display` (3rem, 700, tabular numbers, for big amounts), `text-page-title` (1.875rem, 700), `text-section` (1.25rem, 600), `text-card-title` (1.125rem, 700), `text-overline` (0.75rem, 600, uppercase, 0.15em tracking, muted color) and `text-amount` (700, tabular numbers, for money). All money uses tabular numbers so amounts never jump while counting. UI text is in Spanish.

## Layout

`AppShell` wraps every screen: a sidebar on desktop, a bottom navigation bar on narrow screens, and a top bar with the pause-all button and the "Instalar app" button. Pages (`frontend/app/`) only assemble features; the logic lives in `frontend/features/` (one folder per feature: home, wallet, approvals, pets, settings, belo-bot, boxes, history). The nav order is Cartera, Mis pets, Cajitas, Chat, Historial, Configuración. Content is dense but never a wall of text: short lines, one idea per block, blank space between blocks.

## Elevation & Depth

Almost no shadows and no glass. Depth comes from surface steps and borders: cards sit one step above the background (dark `#232323` on `#181818`; light white on `#F2F5F3`), tiles one step above cards, separated by a `#2E2E2E` / `#D9E0DC` border. Dialogs and sheets use the popover surface. Motion is soft and short: ease `cubic-bezier(0.22, 1, 0.36, 1)`, fast 150ms, base 300ms, slow 700ms.

## Shapes

Base radius is `0.75rem`. The scale is `sm` 7px, `md` 10px, `lg` 12px, `xl` 17px, `2xl` 22px, `3xl` 26px, `4xl` 31px. Buttons are fully rounded (`rounded-full`). Cards use the large radius. Pet icons are flat SVG mascots (`/pets/flat/<name>.svg`, `ICON_STYLE = 'flat'` in `tokens.ts`); the style can be switched in one place (`outline`, `flat` or `3d`).

## Components

All shared UI lives in `frontend/components/common/` and is imported only from `@/components/common`: `Card`, `Chip`, `HeroCard`, `IconTile`, `ProtectionList` (the 3 locks), `AnimatedAmount`, `Wordmark`, `TetherIcon` / `UsdtChip`, `PageHeader`, `SectionHeader`, `EmptyState`, `Overline`, and the controls `ChoiceChips`, `ChoiceCards`, `Stepper`, `CheckRow`, `Field`. Low-level primitives (`Button`, `Switch`, `Input`, `Dialog`, `Slider`, `Sheet`, …) live in `frontend/components/ui/` (shadcn on Base UI).

`Button` variants: `default` (primary), `success`, `outline`, `secondary`, `brand`, `danger-outline`, `ghost`, `destructive`, `link`. Sizes: `default`, `xs`, `sm`, `lg`, `xl` (full width), `icon`, `icon-xs`, `icon-sm`, `icon-lg`. Buttons are maximally reusable: they take text and `onClick`, nothing else — `<Button variant="primary" size="md" onClick={aprobar}>Aprobar</Button>`.

`Chip` has tones for pets, status and warnings. `IconTile` renders the pet image with its fixed color and falls back to a lucide icon when a pet has no SVG yet. `ProtectionList` always shows the three locks. Icons are lucide only.

## Do's and Don'ts

**Do:**
- Build every screen from `@/components/common` plus `@/components/ui` primitives. Inside a feature, never create custom buttons or components.
- Keep one accent (mint / Belo green) and one fixed color per pet.
- Use the semantic tokens and the type utilities; use `tokens.ts` only where a Tailwind class cannot reach (inline styles, SVG, charts, motion).
- Write UI text in Spanish, with lucide icons and zero emojis.
- Keep the approval flow visible: every money proposal shows what it does, why, and waits for the user's yes.
- Keep `tokens.css` and `tokens.ts` in sync (same values, both themes).

**Don't:**
- No purple-blue gradients, no glassmorphism, no bento grids, no centered hero blob — that is AI slop, not this brand.
- No custom colors per screen, no ad-hoc font sizes, no emojis in the UI.
- No new backend endpoints from the frontend; the frontend runs on the mock in `core/mock-data.ts` until the real API is ready.
- Don't use the raw palette variables directly, and don't invent a new pet color.
