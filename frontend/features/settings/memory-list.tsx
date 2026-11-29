'use client'

import { Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { useSWRConfig } from 'swr'
import { Card, Chip, EmptyState } from '@/components/common'
import { Button } from '@/components/ui/button'
import { api } from '@/core/api'
import { MEMORY_PAGE_KEY, useMemory } from '@/core/hooks/use-belopets'

/** Cada cosa que Pulpi sabe de ti, de dónde la sacó y un botón para que la olvide. */
export function MemoryList() {
  const { data: facts, error } = useMemory(true)
  const { mutate } = useSWRConfig()

  const forget = async (id: string) => {
    try {
      const fresh = await api.forgetMemory(id)
      await Promise.all([mutate(MEMORY_PAGE_KEY, fresh, { revalidate: false }), mutate('/memory', fresh, { revalidate: false })])
      toast.success('Listo, Pulpi lo olvidó.')
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'No se pudo borrar.')
    }
  }

  if (error) return <p className="text-sm text-danger">No pudimos leer lo que Pulpi sabe de ti.</p>
  if (!facts) return <p className="text-sm text-muted-foreground">Leyendo…</p>
  if (facts.length === 0) return <EmptyState>Pulpi no recuerda nada de ti. Lo que aprenda de cómo usas la app aparecerá aquí.</EmptyState>

  return (
    <Card as="ul" padding="lg" className="divide-y divide-border">
      {facts.map((m) => (
        <li key={m.id} className="flex items-center gap-3 py-4 first:pt-0 last:pb-0">
          <div className="min-w-0 flex-1">
            <p className="text-pretty">{m.fact}</p>
            <Chip size="sm" className="mt-2">
              Lo sé por tus {m.source}
            </Chip>
          </div>
          <Button variant="ghost" size="sm" onClick={() => forget(m.id)} aria-label={`Olvidar: ${m.fact}`}>
            <Trash2 aria-hidden />
            Olvidar
          </Button>
        </li>
      ))}
    </Card>
  )
}
