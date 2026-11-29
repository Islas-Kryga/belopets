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
  fallbackIcon,
  children,
  badge,
  grayscale,
  className,
  contentClassName,
  /** Retraso de la respiración, para que cada pet respire a su ritmo. */
  animDelay = 0,
}: {
  gradient: readonly [string, string]
  image?: string
  /** Shown instead of the mascot image when the pet has no image file. */
  fallbackIcon?: React.ReactNode
  children: React.ReactNode
  badge?: React.ReactNode
  grayscale?: boolean
  className?: string
  contentClassName?: string
  animDelay?: number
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

        {/* Mascot sits inside the card (white line art), in the bottom-right corner. */}
        <div aria-hidden className="pointer-events-none absolute right-4 bottom-4 z-10">
          {/* Brillo suave que respira detrás del pet. */}
          <motion.span
            className="absolute inset-0 -m-3 rounded-full bg-white/25 blur-2xl"
            animate={reduceMotion ? undefined : { opacity: [0.35, 0.7, 0.35] }}
            transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut', delay: animDelay }}
          />
          <motion.div
            variants={{ rest: { rotate: 0, scale: 1 }, hover: { rotate: -6, scale: 1.06 } }}
            transition={{ type: 'spring', stiffness: 260, damping: 18 }}
            className="relative size-24 sm:size-28"
          >
            {fallbackIcon ? (
              <motion.div
                animate={reduceMotion ? undefined : { y: [0, -5, 0] }}
                transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut', delay: animDelay }}
                className="flex size-full items-center justify-center text-white/80 [&_svg]:size-20 sm:[&_svg]:size-24"
              >
                {fallbackIcon}
              </motion.div>
            ) : image ? (
              <motion.img
                src={image}
                alt=""
                draggable={false}
                className="size-full object-contain"
                animate={reduceMotion ? undefined : { y: [0, -6, 0], scale: [1, 1.06, 1] }}
                transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut', delay: animDelay }}
              />
            ) : null}
          </motion.div>
        </div>
      </div>

      {badge}
    </motion.div>
  )
}
