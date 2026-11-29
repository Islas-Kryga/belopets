import { History, MessageSquareText, MessagesSquare, PawPrint, PiggyBank, Settings, Trophy, Wallet } from 'lucide-react'

export const NAV_ITEMS = [
  { href: '/', label: 'Cartera', icon: Wallet },
  { href: '/pets', label: 'Mis pets', icon: PawPrint },
  // The mobile bottom bar shows only the first four.
  { href: '/historial', label: 'Historial', icon: History },
  { href: '/configuracion', label: 'Configuración', icon: Settings },
  { href: '/cajitas', label: 'Cajitas', icon: PiggyBank },
  { href: '/reporte', label: 'Mi mes', icon: MessagesSquare },
  { href: '/misiones', label: 'Misiones', icon: Trophy },
  { href: '/chat', label: 'Chat', icon: MessageSquareText },
] as const

export function isActive(pathname: string, href: string) {
  return href === '/' ? pathname === '/' : pathname.startsWith(href)
}
