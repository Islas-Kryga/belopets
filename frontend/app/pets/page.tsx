import type { Metadata } from 'next'
import { PageHeader } from '@/components/common'
import { AntExpenses } from '@/features/home/ant-expenses'
import { Simulator } from '@/features/home/simulator'
import { UpcomingCharges } from '@/features/home/upcoming-charges'
import { CreatePetDialog } from '@/features/pets/create-pet-dialog'
import { MissionsList } from '@/features/pets/missions-list'
import { PetsGrid } from '@/features/pets/pets-grid'
import { ReferralCard } from '@/features/pets/referral-card'
import { SubscriptionsList } from '@/features/pets/subscriptions-list'

export const metadata: Metadata = { title: 'Tus Belopets · belo' }

export default function PetsPage() {
  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="Tus Belopets"
        subtitle="Elige quién trabaja para ti. Ninguno mueve dinero sin tu sí."
        action={<CreatePetDialog />}
      />
      <PetsGrid />
      <SubscriptionsList />
      <AntExpenses />
      <UpcomingCharges />
      <ReferralCard />
      <MissionsList />
      <Simulator />
    </div>
  )
}
