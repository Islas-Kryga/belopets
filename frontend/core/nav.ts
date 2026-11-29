import { History, PawPrint, Route, Settings, Wallet } from 'lucide-react'

export const NAV_ITEMS = [
  { href: '/flujo-guiado', label: 'Empezar', icon: Route },
  { href: '/', label: 'Cartera', icon: Wallet },
  { href: '/pets', label: 'Mis pets', icon: PawPrint },
  { href: '/historial', label: 'Historial', icon: History },
  { href: '/configuracion', label: 'Configuración', icon: Settings },
] as const

export function isActive(pathname: string, href: string) {
  return href === '/' ? pathname === '/' : pathname.startsWith(href)
}
