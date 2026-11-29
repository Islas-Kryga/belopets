'use client'

import { ChevronRight } from 'lucide-react'
import { useBeloBotMessage, useBeloBotPanel } from '@/features/belo-bot/belo-bot-panel'
import { PET_GRADIENTS, PET_IMAGES } from '@/core/pets'
import { Chip, HeroCard } from '@/components/common'

export function BeloBotCard() {
  const message = useBeloBotMessage()
  const { setOpen } = useBeloBotPanel()

  return (
    <section aria-label="Mensaje de Pupi">
      <HeroCard gradient={PET_GRADIENTS.belo} image={PET_IMAGES.belo}>
        <div className="flex items-center gap-2">
          <h2 className="text-[22px] leading-tight font-bold">Pupi</h2>
          <Chip tone="glass" size="sm">
            Belo Bot · Agente general
          </Chip>
        </div>
        <p className="mt-3 text-base leading-snug font-semibold text-pretty sm:text-lg" aria-live="polite">
          {message}
        </p>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="mt-auto inline-flex w-fit items-center gap-1 rounded-full bg-black/25 py-1.5 pr-2 pl-3 text-xs font-semibold text-white outline-none transition-colors hover:bg-black/35 focus-visible:ring-3 focus-visible:ring-primary"
        >
          Ver a quién le pasé cada tarea
          <ChevronRight className="size-4" aria-hidden />
        </button>
      </HeroCard>
    </section>
  )
}
