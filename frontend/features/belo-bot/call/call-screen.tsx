'use client'

import { Keyboard, Loader2, Mic, PhoneOff, SendHorizontal, Sparkles, Volume2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Chip, IconTile } from '@/components/common'
import { PauseAllButton } from '@/core/layout/pause-all-button'
import { useProposals } from '@/core/hooks/use-belopets'
import { PendingProposals } from '@/features/approvals/pending-proposals'
import { cn } from '@/lib/utils'
import { type CallView, VoiceCall } from './voice-call'

/** What the status line says and what tapping Pulpi does, per state. */
const STATUS: Record<CallView['status'], { label: string; hint: string; tap: string; icon: React.ReactNode }> = {
  conectando: { label: 'Conectando…', hint: '', tap: 'Pulpi', icon: <Loader2 className="size-4 animate-spin" aria-hidden /> },
  escuchando: { label: 'Te escucho', hint: 'Habla cuando quieras', tap: 'Terminar de hablar', icon: <Mic className="size-4" aria-hidden /> },
  pensando: { label: 'Pensando…', hint: 'Pulpi está revisando tus números', tap: 'Pulpi', icon: <Loader2 className="size-4 animate-spin" aria-hidden /> },
  hablando: { label: 'Pulpi está hablando', hint: 'Toca a Pulpi para interrumpir', tap: 'Interrumpir a Pulpi', icon: <Volume2 className="size-4" aria-hidden /> },
  listo: { label: 'En pausa', hint: 'Toca a Pulpi para hablar', tap: 'Hablar con Pulpi', icon: <Mic className="size-4" aria-hidden /> },
}

/** Call with Pulpi. Voice never approves: proposals appear as the same on-screen cards. */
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
  const [typing, setTyping] = useState(false)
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
      setTyping(false)
    }
  }, [open])

  // Tapping Aprobar (pending → approved) during the call → Pulpi confirms out loud.
  const { data: proposals = [] } = useProposals()
  const seen = useRef<Map<string, string> | null>(null)
  useEffect(() => {
    const prev = seen.current
    seen.current = new Map(proposals.map((p) => [p.id, p.status]))
    if (!prev || !open) return
    for (const p of proposals) if (prev.get(p.id) === 'pending' && p.status === 'approved') call.current?.confirmApproval(p.id)
  }, [proposals, open])

  const status = view?.status ?? 'conectando'
  const info = STATUS[status]
  const showKeyboard = typing || view?.mode === 'text'
  const send = (e: React.FormEvent) => {
    e.preventDefault()
    call.current?.typeText(draft)
    setDraft('')
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        onPointerDown={() => call.current?.wake()}
        className="mx-auto max-h-[92dvh] w-full max-w-lg gap-0 overflow-y-auto rounded-t-3xl border-border bg-card md:bottom-6 md:rounded-3xl"
      >
        <SheetHeader className="flex-row items-center justify-between gap-3 p-5 pb-0">
          <div>
            <SheetTitle className="text-lg font-bold">Llamada con Pulpi</SheetTitle>
            <SheetDescription className="flex items-center gap-1.5" aria-live="polite">
              {info.icon}
              {info.label}
            </SheetDescription>
          </div>
          <Chip tone="neutral" size="sm" icon={<Sparkles className="size-3.5" aria-hidden />}>
            Voz generada por IA
          </Chip>
        </SheetHeader>

        <div className="flex flex-col gap-4 px-5 pt-6 pb-6">
          {/* Pulpi in the middle, like a call: the ring shows who has the turn. */}
          <div className="flex flex-col items-center gap-3">
            <button
              type="button"
              onClick={() => call.current?.tapPupi()}
              aria-label={info.tap}
              disabled={view?.mode === 'text'}
              className={cn(
                'relative grid size-28 place-items-center rounded-full bg-tile outline-none transition-shadow focus-visible:ring-3 focus-visible:ring-ring/60',
                status === 'escuchando' && 'ring-4 ring-primary',
                status === 'hablando' && 'ring-4 ring-violet',
              )}
            >
              {(status === 'escuchando' || status === 'hablando') && (
                <span
                  aria-hidden
                  className={cn('absolute inset-0 animate-ping rounded-full opacity-30 motion-reduce:hidden', status === 'escuchando' ? 'bg-primary' : 'bg-violet')}
                />
              )}
              <IconTile icon="belo" size="xl" className="bg-transparent" />
              {status === 'pensando' && <Loader2 className="absolute -right-1 -bottom-1 size-7 animate-spin rounded-full bg-card p-1 text-violet" aria-hidden />}
            </button>
            {info.hint && view?.mode !== 'text' && <p className="text-sm text-muted-foreground">{info.hint}</p>}
          </div>

          {/* Only the exchange happening now: a call, not a chat log. */}
          <div className="flex min-h-24 flex-col items-center gap-3 text-center" aria-live="polite">
            {view?.caption && (
              <p className={cn('max-w-[90%] text-base', status === 'escuchando' ? 'text-muted-foreground italic' : 'text-foreground/80')}>
                “{view.caption}”
              </p>
            )}
            {view?.reply && <p className="rounded-2xl bg-violet px-4 py-3 text-base leading-relaxed font-medium text-white">{view.reply}</p>}
          </div>

          {view?.notice && (
            <p role="status" className="rounded-xl border border-border px-3 py-2 text-center text-sm text-muted-foreground">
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
              onContextMenu={(e) => e.preventDefault()}
            >
              <Mic aria-hidden />
              {status === 'escuchando' ? 'Suelta para enviar' : 'Mantén presionado para hablar'}
            </Button>
          )}

          {showKeyboard ? (
            <form onSubmit={send} className="flex gap-2">
              <input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Escríbele a Pulpi…"
                aria-label="Escribir a Pulpi"
                autoFocus={typing}
                className="h-11 flex-1 rounded-xl border border-border bg-tile px-3 text-base outline-none focus-visible:ring-3 focus-visible:ring-ring/60"
              />
              <Button type="submit" size="icon" className="size-11 rounded-xl" aria-label="Enviar">
                <SendHorizontal aria-hidden />
              </Button>
            </form>
          ) : (
            <Button variant="ghost" size="sm" className="self-center text-muted-foreground" onClick={() => setTyping(true)}>
              <Keyboard aria-hidden />
              Prefiero escribir
            </Button>
          )}

          {view?.history.length ? (
            <details className="rounded-xl border border-border px-3 py-2 text-sm">
              <summary className="cursor-pointer text-muted-foreground">Lo que hablamos ({view.history.length})</summary>
              <ol className="mt-2 flex flex-col gap-2">
                {view.history.map((h, i) => (
                  <li key={i} className="flex flex-col gap-1">
                    {h.you && <p className="text-muted-foreground">Tú: {h.you}</p>}
                    <p>Pulpi: {h.pupi}</p>
                  </li>
                ))}
              </ol>
            </details>
          ) : null}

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
