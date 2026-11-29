import { Calculator } from 'lucide-react'
import { PET_COLORS, PET_IMAGES } from '@/core/pets'
import type { ActorType } from '@/core/types'
import { cn } from '@/lib/utils'

const SIZES = {
  sm: 'size-10 rounded-xl p-1.5',
  md: 'size-12 rounded-2xl p-2',
  lg: 'size-14 rounded-2xl p-2.5',
  xl: 'size-16 rounded-2xl p-2.5',
} as const

/** A dark rounded tile holding a 3D icon, like belo's shortcut tiles. Pets without an image file (Pulpi) use a lucide icon. */
export function IconTile({
  icon,
  size = 'md',
  alt = '',
  className,
}: {
  icon: ActorType | 'money'
  size?: keyof typeof SIZES
  alt?: string
  className?: string
}) {
  if (icon === 'pulpi') {
    return (
      <span className={cn('inline-flex shrink-0 items-center justify-center bg-tile', SIZES[size], className)}>
        <Calculator className="size-full" style={{ color: PET_COLORS.pulpi }} aria-hidden />
      </span>
    )
  }
  return (
    <span className={cn('inline-flex shrink-0 items-center justify-center bg-tile', SIZES[size], className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={PET_IMAGES[icon]} alt={alt} className="size-full object-contain" draggable={false} />
    </span>
  )
}
