import { agentIcon, agents, colors } from '@/design-system/tokens'
import type { ActorType } from '@/core/types'

/** Local 3D icons in /public/pets (Microsoft Fluent Emoji, MIT). Swap for our own illustrations there. */
export const PET_IMAGES: Record<ActorType | 'money' | 'pulpi', string> = {
  piggie: agents.piggie.image,
  spike: agents.spike.image,
  taxie: agents.taxie.image,
  pulpi: agents.pulpi.image,
  auditor: agents.auditor.image,
  belo: agents.belo.image,
  user: agents.user.image,
  money: agentIcon('money'),
}

export const ACTOR_NAMES: Record<ActorType, string> = {
  piggie: 'Piggie',
  spike: 'Spike',
  taxie: 'Taxie',
  auditor: 'Auditor',
  belo: 'Belo Bot',
  user: 'Tú',
}

export const PET_COLORS: Record<ActorType, string> = {
  piggie: agents.piggie.color,
  spike: agents.spike.color,
  taxie: agents.taxie.color,
  auditor: agents.auditor.color,
  belo: colors.brand,
  user: agents.user.color,
}

export const PET_GRADIENTS: Record<'piggie' | 'spike' | 'taxie' | 'belo' | 'auditor', readonly [string, string]> = {
  piggie: agents.piggie.gradient,
  spike: agents.spike.gradient,
  taxie: agents.taxie.gradient,
  belo: agents.belo.gradient,
  auditor: agents.auditor.gradient,
}
