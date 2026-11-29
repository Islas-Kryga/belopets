'use client'

import { createClient, type Session } from '@supabase/supabase-js'
import { useEffect, useState } from 'react'

/**
 * Cuentas con dinero virtual (Supabase Auth). Sin las variables públicas, no
 * hay registro y la app sigue como demo (Valeria). La clave es la publicable:
 * puede ir al navegador; la base solo deja a cada quien ver su propia fila.
 */
const URL = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? ''
const KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? ''

export const AUTH_ENABLED = URL !== '' && KEY !== ''

export const supabase = AUTH_ENABLED ? createClient(URL, KEY) : null

/** Token de la sesión actual (se renueva solo), o null si se usa la demo. */
export async function accessToken(): Promise<string | null> {
  if (!supabase) return null
  const { data } = await supabase.auth.getSession()
  return data.session?.access_token ?? null
}

export function useSession(): { session: Session | null; ready: boolean } {
  const [session, setSession] = useState<Session | null>(null)
  const [ready, setReady] = useState(!supabase)
  useEffect(() => {
    if (!supabase) return
    void supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setReady(true)
    })
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next))
    return () => data.subscription.unsubscribe()
  }, [])
  return { session, ready }
}
