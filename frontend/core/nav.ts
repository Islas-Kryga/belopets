import { History, MessageSquareText, MessagesSquare, PawPrint, PiggyBank, Route, Settings, Trophy, Wallet } from 'lucide-react'

export const NAV_ITEMS = [
  { href: '/flujo-guiado', label: 'Empezar', icon: Route },
  { href: '/', label: 'Cartera', icon: Wallet },
  { href: '/pets', label: 'Mis pets', icon: PawPrint },
  // The mobile bottom bar shows only the first four.
  { href: '/cajitas', label: 'Cajitas', icon: PiggyBank },
  { href: '/chat', label: 'Chat', icon: MessageSquareText },
  { href: '/reporte', label: 'Mi mes', icon: MessagesSquare },
  { href: '/historial', label: 'Historial', icon: History },
  { href: '/misiones', label: 'Misiones', icon: Trophy },
  { href: '/configuracion', label: 'Configuración', icon: Settings },
] as const

export function isActive(pathname: string, href: string) {
  return href === '/' ? pathname === '/' : pathname.startsWith(href)
}
