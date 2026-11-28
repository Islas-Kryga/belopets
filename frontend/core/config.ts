export const API_URL = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, '') ?? ''

export const USE_MOCK = API_URL === ''

/** "conectado" when a real backend talks to belo's MCP; "simulado" while running on mock data. */
export const BELO_MCP_MODE: 'simulado' | 'conectado' =
  process.env.NEXT_PUBLIC_BELO_MCP_MODE === 'conectado' ? 'conectado' : 'simulado'

export const UNDO_WINDOW_MS = 30_000
