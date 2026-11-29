'use client'

import { Loader2, Mic, PhoneOff, SendHorizontal, Sparkles, Volume2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Chip, IconTile } from '@/components/common'
import { PauseAllButton } from '@/core/layout/pause-all-button'
import { useProposals } from '@/core/hooks/use-belopets'
import { PendingProposals } from '@/features/approvals/pending-proposals'
import { cn } from '@/lib/utils'
import { type CallView, VoiceCall } from './voice-call'

const STATUS: Record<CallView['status'], { label: string; icon: React.ReactNode }> = {
  conectando: { label: 'Conectando…', icon: <Loader2 className="size-4 animate-spin" aria-hidden /> },
  escuchando: { label: 'Escuchando', icon: <Mic className="size-4" aria-hidden /> },
  pensando: { label: 'Pensando…', icon: <Loader2 className="size-4 animate-spin" aria-hidden /> },
  hablando: { label: 'Hablando', icon: <Volume2 className="size-4" aria-hidden /> },
  listo: { label: 'Te escucho', icon: <Mic className="size-4" aria-hidden /> },
}

/** Call with Belo Bot. Voice never approves: proposals appear as the same on-screen cards. */
export function CallScreen({
  open,
  onOpenChange,
  fallback,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  fallback: (text: string) => string
}) {
  const [view, setView] = useState<CallView | null>(null)
  const [draft, setDraft] = useState('')
  const call = useRef<VoiceCall | null>(null)
  const fallbackRef = useRef(fallback)
  fallbackRef.current = fallback

  useEffect(() => {
    if (!open) return
    const c = new VoiceCall(setView, (t) => fallbackRef.current(t))
    call.current = c
    c.start()
    return () => {
      c.hangUp()
      call.current = null
      setView(null)
    }
  }, [open])

  // Tapping Aprobar (pending → approved) during the call → Belo Bot confirms out loud.
  const { data: proposals = [] } = useProposals()
  const seen = useRef<Map<string, string> | null>(null)
  useEffect(() => {
    const prev = seen.current
    seen.current = new Map(proposals.map((p) => [p.id, p.status]))
    if (!prev || !open) return
    for (const p of proposals) if (prev.get(p.id) === 'pending' && p.status === 'approved') call.current?.confirmApproval(p.id)
  }, [proposals, open])

  const status = STATUS[view?.status ?? 'conectando']
  const send = (e: React.FormEvent) => {
    e.preventDefault()
    call.current?.typeText(draft)
    setDraft('')
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="mx-auto max-h-[90dvh] w-full max-w-lg gap-0 overflow-y-auto rounded-t-3xl border-border bg-card md:bottom-6 md:rounded-3xl"
      >
        <SheetHeader className="flex-row items-center gap-3 p-5 pb-3">
          <IconTile icon="belo" size="lg" />
          <div className="flex-1">
            <SheetTitle className="text-lg font-bold">Llamada con Pupi</SheetTitle>
            <SheetDescription className="flex items-center gap-1.5" aria-live="polite">
              {status.icon}
              {status.label}
            </SheetDescription>
          </div>
          <Chip tone="neutral" size="sm" icon={<Sparkles className="size-3.5" aria-hidden />}>
            Voz generada por IA
          </Chip>
        </SheetHeader>

        <div className="flex flex-col gap-4 px-5 pb-6">
          {view?.history.length ? (
            <ol aria-label="Lo que hablamos" className="flex flex-col gap-2 opacity-70">
              {view.history.map((h, i) => (
                <li key={i} className="flex flex-col gap-2">
                  {h.you && <p className="max-w-[85%] self-end rounded-2xl rounded-tr-sm bg-tile px-3 py-2 text-sm">{h.you}</p>}
                  <p className="max-w-[85%] rounded-2xl rounded-tl-sm bg-violet/80 px-3 py-2 text-sm text-white">{h.pupi}</p>
                </li>
              ))}
            </ol>
          ) : null}
          {view?.caption && (
            <p
              className={cn(
                'max-w-[85%] self-end rounded-2xl rounded-tr-sm bg-tile px-4 py-3 text-base',
                view.status === 'escuchando' && 'text-muted-foreground italic',
              )}
            >
              {view.caption}
            </p>
          )}
          {view?.reply ? (
            <p aria-live="polite" className="rounded-2xl rounded-tl-sm bg-violet p-4 text-base leading-relaxed font-medium text-white">
              {view.reply}
            </p>
          ) : view?.status === 'pensando' ? (
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" aria-hidden />
              Pupi está revisando tus números…
            </p>
          ) : null}
          {view?.notice && (
            <p role="status" className="rounded-xl border border-border px-3 py-2 text-sm text-muted-foreground">
              {view.notice}
            </p>
          )}

          {view?.mode === 'ptt' && (
            <Button
              size="lg"
              className="h-14 touch-none rounded-2xl text-base select-none"
              onPointerDown={() => call.current?.pressStart()}
              onPointerUp={() => call.current?.pressEnd()}
              onPointerLeave={() => call.current?.pressEnd()}
            >
              <Mic aria-hidden />
              {view.status === 'escuchando' ? 'Suelta para enviar' : 'Mantén presionado para hablar'}
            </Button>
          )}

          <form onSubmit={send} className="flex gap-2">
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="O escríbele a Pupi…"
              aria-label="Escribir a Pupi"
              className="h-11 flex-1 rounded-xl border border-border bg-tile px-3 text-base outline-none focus-visible:ring-3 focus-visible:ring-ring/60"
            />
            <Button type="submit" size="icon" className="size-11 rounded-xl" aria-label="Enviar">
              <SendHorizontal aria-hidden />
            </Button>
          </form>

          <PendingProposals />

          <div className="flex gap-2">
            <PauseAllButton className="flex-1" />
            <Button variant="danger-outline" className="flex-1" onClick={() => onOpenChange(false)}>
              <PhoneOff aria-hidden />
              Colgar
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  )
}
