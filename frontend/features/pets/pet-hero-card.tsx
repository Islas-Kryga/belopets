'use client'

import { Calculator } from 'lucide-react'
import { motion, useReducedMotion } from 'framer-motion'
import { Flame, ShieldCheck } from 'lucide-react'
import { formatUSDShort } from '@/core/format'
import { PET_GRADIENTS, PET_IMAGES } from '@/core/pets'
import type { WorkerPetType } from '@/core/types'
import { cn } from '@/lib/utils'
import { AnimatedAmount, Chip, HeroCard } from '@/components/common'

const formatInt = (v: number) => Math.round(v).toString()

export function PetHeroCard({
  type,
  name,
  job,
  keyValue,
  keyFormat = 'usd',
  keyLabel,
  active,
  paused,
  limit,
  pendingCount = 0,
  level,
  streakWeeks,
  animDelay = 0,
}: {
  type: WorkerPetType
  name: string
  job: string
  keyValue: number
  keyFormat?: 'usd' | 'int'
  keyLabel: string
  active: boolean
  paused: boolean
  limit: number
  pendingCount?: number
  level?: number
  streakWeeks?: number
  animDelay?: number
}) {
  const reduceMotion = useReducedMotion()
  const on = active && !paused
  const petLevel = level ?? 1
  const streak = streakWeeks ?? 0
  const mood = streak >= 3 ? 'está en su mejor momento' : streak >= 1 ? 'está contento' : 'está empezando'

  return (
    <HeroCard
      gradient={PET_GRADIENTS[type]}
      image={type === 'pulpi' ? undefined : PET_IMAGES[type]}
      fallbackIcon={type === 'pulpi' ? <Calculator aria-hidden /> : undefined}
      grayscale={paused}
      animDelay={animDelay}
      badge={
        pendingCount > 0 && on ? (
          <motion.span
            className="absolute top-4 right-4 z-30 inline-flex items-center gap-1.5 rounded-full bg-warning px-2.5 py-1 text-xs font-semibold text-black"
            animate={reduceMotion ? undefined : { scale: [1, 1.08, 1] }}
            transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
          >
            <span className="size-1.5 rounded-full bg-black" aria-hidden />
            {pendingCount} por aprobar
          </motion.span>
        ) : null
      }
    >
      <div className="flex items-center gap-2">
        <h2 className="text-[22px] leading-tight font-bold">{name}</h2>
        <Chip tone={on ? 'glass' : 'glassDark'} size="sm">
          {on ? 'Activo' : 'Pausado'}
        </Chip>
      </div>
      <p className="mt-0.5 text-sm font-medium text-white/90 text-pretty">{job}</p>
      <p className="mt-3 flex items-baseline gap-1.5">
        <AnimatedAmount
          value={keyValue}
          format={keyFormat === 'usd' ? formatUSDShort : formatInt}
          className="text-3xl leading-none"
        />
        <span className="text-sm font-semibold text-white/90">{keyLabel}</span>
      </p>
      <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-white/85">
        <Flame className="size-3.5 shrink-0" aria-hidden />
        Nivel {petLevel} · Racha de {streak} {streak === 1 ? 'quincena' : 'quincenas'}
      </p>
      <p className="mt-0.5 text-xs font-medium text-white/70">
        {name} {mood}
      </p>
      <p className="mt-auto flex items-center gap-1.5 pt-3 text-xs font-semibold text-white/90">
        <ShieldCheck className="size-3.5 shrink-0" aria-hidden />
        {limit > 0 ? `Tope ${formatUSDShort(limit)} por movimiento` : 'Solo lectura · no mueve dinero'}
      </p>
    </HeroCard>
  )
}
