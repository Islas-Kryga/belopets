'use client'

import { motion, useReducedMotion } from 'framer-motion'
import { cn } from '@/lib/utils'

/**
 * Gradient "total balance" style card with a 3D mascot peeking from the
 * bottom-right corner. Used by PetHeroCard and BeloBotCard.
 */
export function HeroCard({
  gradient,
  image,
  children,
  badge,
  grayscale,
  className,
  contentClassName,
}: {
  gradient: readonly [string, string]
  image: string
  children: React.ReactNode
  badge?: React.ReactNode
  grayscale?: boolean
  className?: string
  contentClassName?: string
}) {
  const reduceMotion = useReducedMotion()
  const [from, to] = gradient

  return (
    <motion.div
      initial="rest"
      animate="rest"
      whileHover="hover"
      className={cn('relative transition-[filter] duration-500', grayscale && 'grayscale', className)}
    >
      <div
        className="relative min-h-[180px] overflow-hidden rounded-3xl"
        style={{ backgroundImage: `linear-gradient(315deg, ${from}, ${to})` }}
      >
        <div
          aria-hidden
          className="absolute inset-0"
          style={{ backgroundImage: 'linear-gradient(90deg, rgba(0,0,0,0.22), rgba(0,0,0,0) 70%)' }}
        />
        <span aria-hidden className="absolute -top-10 right-10 size-36 rounded-full bg-white/15 blur-2xl" />
        <span aria-hidden className="absolute -bottom-12 left-1/3 size-28 rounded-full bg-white/15 blur-2xl" />
        <span aria-hidden className="absolute top-4 right-[38%] text-lg text-white/40">
          ✦
        </span>
        <span aria-hidden className="absolute top-12 right-6 text-xs text-white/40">
          ✦
        </span>
        <span aria-hidden className="absolute bottom-6 left-[55%] text-sm text-white/30">
          ✦
        </span>
        <div className={cn('relative z-10 flex min-h-[180px] flex-col p-5 pr-32 text-white sm:pr-36', contentClassName)}>
          {children}
        </div>
      </div>

      <motion.div
        aria-hidden
        variants={{ rest: { rotate: 0, scale: 1 }, hover: { rotate: -8, scale: 1.05 } }}
        transition={{ type: 'spring', stiffness: 260, damping: 18 }}
        className="pointer-events-none absolute -right-3 -bottom-3 z-20 size-[132px] sm:size-[140px]"
      >
        <motion.img
          src={image}
          alt=""
          draggable={false}
          className="size-full object-contain drop-shadow-[0_12px_18px_rgba(0,0,0,0.35)]"
          animate={reduceMotion ? undefined : { y: [0, -6, 0] }}
          transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
        />
      </motion.div>

      {badge}
    </motion.div>
  )
}
