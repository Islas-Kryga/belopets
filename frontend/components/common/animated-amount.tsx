'use client'

import { animate, useReducedMotion } from 'framer-motion'
import { useEffect, useRef } from 'react'
import { formatUSD } from '@/core/format'
import { cn } from '@/lib/utils'

export function AnimatedAmount({
  value,
  className,
  suffix,
  format = formatUSD,
}: {
  value: number
  className?: string
  suffix?: string
  format?: (value: number) => string
}) {
  const ref = useRef<HTMLSpanElement>(null)
  const previous = useRef(value)
  const reduceMotion = useReducedMotion()

  useEffect(() => {
    const node = ref.current
    if (!node) return
    if (reduceMotion || previous.current === value) {
      node.textContent = format(value)
      previous.current = value
      return
    }
    const controls = animate(previous.current, value, {
      duration: 0.9,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => {
        node.textContent = format(v)
      },
    })
    previous.current = value
    return () => controls.stop()
  }, [value, reduceMotion, format])

  return (
    <span className={cn('font-bold tabular-nums', className)}>
      <span ref={ref}>{format(value)}</span>
      {suffix ? <span className="ml-1">{suffix}</span> : null}
    </span>
  )
}
