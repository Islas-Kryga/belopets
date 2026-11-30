import type { Metadata } from 'next'
import { PageHeader } from '@/components/common'
import { BeloBotCard } from '@/features/belo-bot/belo-bot-card'
import { ChatView } from '@/features/belo-bot/chat-view'
import { ProactiveBudget } from '@/features/home/proactive-budget'

export const metadata: Metadata = { title: 'Chat con Belo Bot · belo' }

export default async function ChatPage({ searchParams }: { searchParams: Promise<{ pregunta?: string | string[] }> }) {
  const { pregunta } = await searchParams
  const initialQuestion = Array.isArray(pregunta) ? pregunta[0] : pregunta
  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="Chat con Belo Bot"
        subtitle="Pulpi orquesta a tus pets. Pídele algo y te muestra qué propone antes de mover nada."
      />
      <ChatView initialQuestion={initialQuestion} />
      <ProactiveBudget />
      <BeloBotCard />
    </div>
  )
}
