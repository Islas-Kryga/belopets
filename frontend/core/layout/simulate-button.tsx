'use client'

import { Play } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { api, useAction } from '@/core/hooks/use-belopets'
import { cn } from '@/lib/utils'

export function SimulateButton({ className }: { className?: string }) {
  const run = useAction()
  const router = useRouter()

  return (
    <Button
      size="sm"
      variant="outline"
      className={cn('h-9 border-border bg-elevated px-4 text-xs font-semibold dark:bg-elevated', className)}
      onClick={() =>
        run(async () => {
          await api.simulateIncome()
          router.push('/')
          toast.success('Llegó un pago de $500 USDT de Estudio Nube.')
        })
      }
    >
      <Play className="fill-current" aria-hidden />
      Simular pago<span className="hidden md:inline"> entrante</span>
    </Button>
  )
}
