import { agentIcon, agents, colors } from '@/design-system/tokens'
import type { ActorType } from '@/core/types'

/** Local 3D icons in /public/pets (Microsoft Fluent Emoji, MIT). Swap for our own illustrations there. Pulpi has no image file yet: IconTile and PetHeroCard show a lucide icon instead. */
export const PET_IMAGES: Record<Exclude<ActorType, 'pulpi'> | 'money', string> = {
  piggie: agents.piggie.image,
  spike: agents.spike.image,
  taxie: agents.taxie.image,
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
  pulpi: 'Pulpi',
  belo: 'Belo Bot',
  user: 'Tú',
}

export const PET_COLORS: Record<ActorType, string> = {
  piggie: agents.piggie.color,
  spike: agents.spike.color,
  taxie: agents.taxie.color,
  auditor: agents.auditor.color,
  pulpi: '#0EA5E9',
  belo: colors.brand,
  user: agents.user.color,
}

export const PET_GRADIENTS: Record<'piggie' | 'spike' | 'taxie' | 'pulpi' | 'belo' | 'auditor', readonly [string, string]> = {
  piggie: agents.piggie.gradient,
  spike: agents.spike.gradient,
  taxie: agents.taxie.gradient,
  pulpi: ['#38BDF8', '#0369A1'],
  belo: agents.belo.gradient,
  auditor: agents.auditor.gradient,
}
