const usd = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

const usdShort = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
})

export function formatUSD(value: number) {
  return usd.format(value)
}

export function formatUSDShort(value: number) {
  return usdShort.format(value)
}

export function formatTime(iso: string) {
  const date = new Date(iso)
  const diffMin = Math.round((Date.now() - date.getTime()) / 60000)
  if (diffMin < 1) return 'Ahora'
  if (diffMin < 60) return `Hace ${diffMin} min`
  const time = date.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })
  const startOfToday = new Date()
  startOfToday.setHours(0, 0, 0, 0)
  const dayDiff = Math.ceil((startOfToday.getTime() - date.getTime()) / 86400000)
  if (dayDiff <= 0) return `Hoy, ${time}`
  if (dayDiff === 1) return `Ayer, ${time}`
  return date.toLocaleDateString('es-AR', { day: 'numeric', month: 'short' })
}

export function hoursUntil(iso: string) {
  return Math.max(0, Math.round((new Date(iso).getTime() - Date.now()) / 3600000))
}
