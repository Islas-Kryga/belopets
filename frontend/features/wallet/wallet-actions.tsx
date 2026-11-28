'use client'

import { ArrowLeftRight, Archive, Plus, Send } from 'lucide-react'
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { MoneySummary } from '@/features/home/money-summary'
import { MoneyDialog } from '@/features/wallet/money-dialog'

function ActionButton({ icon: Icon, label, ...props }: { icon: typeof Plus; label: string } & React.ComponentProps<'button'>) {
  return (
    <button
      type="button"
      {...props}
      className="group flex flex-col items-center gap-2 text-sm font-medium outline-none"
    >
      <span className="flex size-16 items-center justify-center rounded-full bg-brand text-white shadow-lg shadow-brand/30 transition-transform group-hover:scale-105 group-focus-visible:ring-3 group-focus-visible:ring-ring/60 group-active:scale-95 sm:size-[72px]">
        <Icon className="size-6" aria-hidden />
      </span>
      {label}
    </button>
  )
}

/** The four round shortcuts under the balance, like belo's wallet. */
export function WalletActions() {
  return (
    <nav aria-label="Acciones de tu cartera" className="grid grid-cols-4 gap-2">
      <MoneyDialog action="deposit" trigger={<ActionButton icon={Plus} label="Ingresar" />} />
      <MoneyDialog action="send" trigger={<ActionButton icon={Send} label="Enviar" />} />
      <MoneyDialog action="convert" trigger={<ActionButton icon={ArrowLeftRight} label="Convertir" />} />
      <Dialog>
        <DialogTrigger render={<ActionButton icon={Archive} label="Resumen" />} />
        <DialogContent className="rounded-3xl border border-border bg-card p-5 sm:max-w-md">
          <DialogTitle className="sr-only">Resumen de tu dinero</DialogTitle>
          <MoneySummary />
        </DialogContent>
      </Dialog>
    </nav>
  )
}
