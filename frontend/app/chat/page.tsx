import type { Metadata } from 'next'
import { PageHeader } from '@/components/common'
import { ChatView } from '@/features/belo-bot/chat-view'

export const metadata: Metadata = { title: 'Chat con Belo Bot · belo' }

export default function ChatPage() {
  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="Chat con Belo Bot"
        subtitle="Pupi orquesta a tus pets. Pídele algo y te muestra qué propone antes de mover nada."
      />
      <ChatView />
    </div>
  )
}
