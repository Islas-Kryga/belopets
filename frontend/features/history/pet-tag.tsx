import { ACTOR_NAMES, PET_COLORS } from '@/core/pets'
import type { ActorType } from '@/core/types'

/** Belo's brand violet is too dark for small text on the dark card. */
const tagColor = (actor: ActorType) => (actor === 'belo' ? '#B794F6' : PET_COLORS[actor])

export const isPetActor = (actor: ActorType) => actor !== 'user'

/** Small uppercase label with the pet's color, e.g. "PIGGIE". */
export function PetTag({ actor }: { actor: ActorType }) {
  const color = tagColor(actor)
  return (
    <span
      className="inline-block shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-bold tracking-wider uppercase"
      style={{ color, backgroundColor: `color-mix(in srgb, ${color} 18%, transparent)` }}
    >
      {ACTOR_NAMES[actor]}
    </span>
  )
}
