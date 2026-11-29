'use client'

import { Play } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { api, useAction } from '@/core/hooks/use-belopets'

export function SimulateButton() {
  const run = useAction()
  const router = useRouter()

  return (
    <Button
      size="sm"
      variant="outline"
      className="fixed right-4 bottom-24 z-40 h-9 border-border bg-elevated px-4 text-xs font-semibold md:right-6 md:bottom-6 dark:bg-elevated"
      onClick={() =>
        run(async () => {
          await api.simulateIncome()
          router.push('/')
          toast.success('Llegó un pago de $500 USDC de Estudio Nube.')
        })
      }
    >
      <Play className="fill-current" aria-hidden />
      Simular pago entrante
    </Button>
  )
}
