'use client'

import { Pause, Play } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { api, useAction, useStatus } from '@/core/hooks/use-belopets'
import { cn } from '@/lib/utils'

export function useResume() {
  const run = useAction()
  return () =>
    run(async () => {
      await api.pauseAll(false)
      toast.success('Tus pets volvieron a trabajar.')
    })
}

export function PauseAllButton({ className }: { className?: string }) {
  const { data: status } = useStatus()
  const run = useAction()
  const resume = useResume()
  const [open, setOpen] = useState(false)

  if (status?.paused) {
    return (
      <Button
        variant="outline"
        className={cn('border-success/60 text-foreground hover:bg-success/10', className)}
        onClick={resume}
      >
        <Play aria-hidden />
        Reactivar
      </Button>
    )
  }

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger
        render={
          <Button
            variant="outline"
            className={cn(
              'border-danger/70 bg-transparent text-negative hover:bg-danger/10 hover:text-negative dark:bg-transparent dark:hover:bg-danger/10',
              className,
            )}
          />
        }
      >
        <Pause aria-hidden />
        Pausar todos
      </AlertDialogTrigger>
      <AlertDialogContent className="rounded-3xl border border-border p-6 sm:max-w-md data-[size=default]:sm:max-w-md">
        <AlertDialogHeader>
          <AlertDialogTitle>¿Pausar a todos tus pets?</AlertDialogTitle>
          <AlertDialogDescription>
            Ninguno podrá proponer nada hasta que los reactives.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="gap-2">
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            className="bg-danger text-white hover:bg-danger/90"
            onClick={() =>
              run(async () => {
                setOpen(false)
                await api.pauseAll(true)
                toast('Pets en pausa. Nada se moverá.')
              })
            }
          >
            <Pause aria-hidden />
            Pausar todos
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
