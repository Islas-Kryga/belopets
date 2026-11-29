/**
 * Belopets Design System — tokens for TypeScript (inline styles, charts, gradients).
 * Same values as design-system/tokens.css. Prefer Tailwind classes; use these only
 * where a class can't reach (style={{}}, SVG, canvas, framer-motion).
 * Canonical doc: DESIGN.md at the repo root (Google design.md format).
 * `colors` = dark theme (default). `colorsLight` = light theme.
 */

export const palette = {
  neutral: {
    950: '#0B0B0B',
    900: '#181818',
    850: '#232323',
    800: '#2A2A2A',
    750: '#2E2E2E',
    600: '#6E6E6E',
    400: '#A0A0A0',
    0: '#FFFFFF',
  },
  mint: { 400: '#75F5C1', 500: '#5EEBB0' },
  violet: { 500: '#7C3AED', 600: '#5D18D1', 700: '#4A12B0' },
  red: { 500: '#FF3A44' },
  yellow: { 400: '#FFDA03' },
  usdc: { 500: '#2775CA' },
} as const

export const colors = {
  background: palette.neutral[900],
  card: palette.neutral[850],
  tile: palette.neutral[800],
  border: palette.neutral[750],
  text: palette.neutral[0],
  textSecondary: palette.neutral[400],
  textTertiary: palette.neutral[600],
  primary: palette.mint[400],
  primaryForeground: palette.neutral[950],
  brand: palette.violet[600],
  brandDark: palette.violet[700],
  success: palette.mint[400],
  danger: palette.red[500],
  warning: palette.yellow[400],
} as const

/** Light theme — same keys as `colors`, values from the `:root` block in tokens.css. */
export const colorsLight = {
  background: '#F2F5F3',
  card: '#FFFFFF',
  tile: '#E9EFEB',
  border: '#D9E0DC',
  text: palette.neutral[950],
  textSecondary: '#5B6660',
  textTertiary: '#9AA5A0',
  primary: '#0E7A55',
  primaryForeground: palette.neutral[0],
  brand: palette.violet[600],
  brandDark: palette.violet[700],
  success: '#0E7A55',
  danger: palette.red[500],
  warning: palette.yellow[400],
} as const

/**
 * Icon style for every agent/pet image. Change this one value to switch the whole app:
 * 'outline' = white line art (SVG) · 'flat' = simple 2D color (SVG) · '3d' = Fluent 3D (PNG)
 */
export const ICON_STYLE = 'flat' as 'outline' | 'flat' | '3d'

export const agentIcon = (name: string) =>
  ICON_STYLE === '3d' ? `/pets/${name}.png` : `/pets/${ICON_STYLE}/${name}.svg`

/** One accent per agent. Gradients go from light (top-left) to dark (bottom-right). */
export const agents = {
  piggie: { color: '#F472B6', gradient: ['#F472B6', '#BE185D'], image: agentIcon('piggie') },
  spike: { color: '#14B8A6', gradient: ['#2DD4BF', '#0F766E'], image: agentIcon('spike') },
  taxie: { color: '#FB923C', gradient: ['#FDBA74', '#EA580C'], image: agentIcon('taxie') },
  pulpi: { color: '#0EA5E9', gradient: ['#38BDF8', '#0369A1'], image: agentIcon('pulpi') },
  auditor: { color: '#A78BFA', gradient: ['#A78BFA', '#6D28D9'], image: agentIcon('auditor') },
  pulpi: { color: '#0EA5E9', gradient: ['#38BDF8', '#0369A1'], image: agentIcon('pulpi') },
  belo: { color: palette.violet[600], gradient: [palette.violet[500], palette.violet[600]], image: agentIcon('belo') },
  user: { color: palette.neutral[400], gradient: [palette.neutral[600], palette.neutral[800]], image: agentIcon('user') },
} as const satisfies Record<string, { color: string; gradient: readonly [string, string]; image: string }>

export const motion = {
  ease: [0.22, 1, 0.36, 1] as const,
  spring: { type: 'spring', stiffness: 260, damping: 28 } as const,
  springBouncy: { type: 'spring', stiffness: 420, damping: 14 } as const,
  float: { y: [0, -6, 0], duration: 3 },
} as const

export const fonts = { sans: 'Inter' } as const
