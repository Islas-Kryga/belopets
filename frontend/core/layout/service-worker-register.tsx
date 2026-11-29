'use client'

import { useEffect, useState } from 'react'
import { Download } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'

/** Evento que el navegador dispara cuando la app se puede instalar. */
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

/**
 * Registra el service worker solo en producción y solo si el navegador lo soporta.
 * No renderiza nada.
 */
export function ServiceWorkerRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production') return
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).catch(() => {
        // Sin SW la app sigue funcionando normal; solo no hay caché offline.
      })
    }

    // La app instalada puede quedar abierta días: al volver a ella, mira si hay versión nueva.
    let offered = false
    const check = async () => {
      if (offered || document.hidden) return
      try {
        const { build } = (await (await fetch('/version', { cache: 'no-store' })).json()) as { build: string }
        if (!build || build === process.env.NEXT_PUBLIC_BUILD_ID) return
        offered = true
        toast('Hay una versión nueva de Belopets', {
          duration: Infinity,
          action: { label: 'Actualizar', onClick: () => window.location.reload() },
        })
      } catch {
        // Sin conexión: se revisa la próxima vez.
      }
    }
    void check()
    const id = setInterval(check, 5 * 60_000)
    document.addEventListener('visibilitychange', check)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', check)
    }
  }, [])

  return null
}

/**
 * Botón "Instalar app": solo aparece cuando el navegador dice que la app
 * se puede instalar (evento beforeinstallprompt). Al tocarlo dispara el
 * diálogo del navegador y limpia el estado según la elección.
 */
export function InstallAppButton({ className }: { className?: string }) {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null)

  useEffect(() => {
    const onBeforeInstallPrompt = (event: Event) => {
      event.preventDefault()
      setDeferredPrompt(event as BeforeInstallPromptEvent)
    }
    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt)
    return () => window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt)
  }, [])

  if (!deferredPrompt) return null

  const install = async () => {
    await deferredPrompt.prompt()
    const { outcome } = await deferredPrompt.userChoice
    if (outcome === 'accepted') setDeferredPrompt(null)
  }

  return (
    <Button type="button" variant="outline" size="sm" onClick={install} className={className}>
      <Download aria-hidden />
      Instalar app
    </Button>
  )
}
