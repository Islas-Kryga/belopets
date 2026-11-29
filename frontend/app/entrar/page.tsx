'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { toast } from 'sonner'
import { useSWRConfig } from 'swr'
import { AUTH_ENABLED, supabase } from '@/core/auth'
import { Card } from '@/components/common'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

/**
 * Crear cuenta o entrar. Cada cuenta nueva arranca con dinero virtual
 * ($500 libres y sus cajitas) y se guarda en Supabase: nada es plata real.
 */
export default function EntrarPage() {
  const router = useRouter()
  const { mutate } = useSWRConfig()
  const [mode, setMode] = useState<'crear' | 'entrar'>('crear')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [resending, setResending] = useState(false)

  if (!AUTH_ENABLED || !supabase) {
    return (
      <Card padding="lg" className="mx-auto max-w-md">
        <h1 className="text-2xl font-bold">Cuentas aún no disponibles</h1>
        <p className="mt-2 text-sm text-muted-foreground">Por ahora puedes probar la demo con Valeria.</p>
      </Card>
    )
  }

  const auth = supabase.auth

  /** La contraseña nueva necesita: 8+, mayúscula, minúscula, número y especial. */
  const REQUISITOS = [
    { texto: '8 caracteres o más', ok: (c: string) => c.length >= 8 },
    { texto: 'Una mayúscula', ok: (c: string) => /[A-Z]/.test(c) },
    { texto: 'Una minúscula', ok: (c: string) => /[a-z]/.test(c) },
    { texto: 'Un número', ok: (c: string) => /[0-9]/.test(c) },
    { texto: 'Un carácter especial', ok: (c: string) => /[^A-Za-z0-9]/.test(c) },
  ]

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (mode === 'crear' && !REQUISITOS.every((r) => r.ok(password))) {
      toast.error('Tu contraseña necesita 8 caracteres o más, una mayúscula, una minúscula, un número y un carácter especial.')
      return
    }
    setBusy(true)
    try {
      const { data, error } =
        mode === 'crear'
          ? await auth.signUp({ email, password, options: { data: { name: name.trim() }, emailRedirectTo: `${window.location.origin}/entrar` } })
          : await auth.signInWithPassword({ email, password })
      if (error) throw error
      if (!data.session) {
        toast.success('Te mandamos un correo para confirmar tu cuenta. Después entra aquí.')
        setMode('entrar')
        return
      }
      await mutate(() => true, undefined, { revalidate: true })
      toast.success(mode === 'crear' ? 'Listo. Tienes $500 virtuales para probar.' : 'Hola de nuevo.')
      router.push('/')
    } catch (err) {
      toast.error(err instanceof Error ? traducir(err.message) : 'No pudimos entrar. Intenta de nuevo.')
    } finally {
      setBusy(false)
    }
  }

  /** Reenvía el correo de confirmación (para cuando no llega). */
  const reenviar = async () => {
    if (!email) {
      toast.error('Escribe tu correo arriba para reenviarlo.')
      return
    }
    setResending(true)
    try {
      const { error } = await auth.resend({ type: 'signup', email, options: { emailRedirectTo: `${window.location.origin}/entrar` } })
      if (error) throw error
      toast.success('Te reenviamos el correo. Revisa tu bandeja (y spam).')
    } catch (err) {
      toast.error(err instanceof Error ? traducir(err.message) : 'No pudimos reenviarlo. Intenta de nuevo.')
    } finally {
      setResending(false)
    }
  }

  return (
    <Card padding="lg" className="mx-auto w-full max-w-md">
      <h1 className="text-2xl font-bold">{mode === 'crear' ? 'Crea tu cuenta' : 'Entra a tu cuenta'}</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Pruebas con dinero virtual: tus pets proponen y nada se mueve sin tu sí. No es plata real.
      </p>
      <form onSubmit={submit} className="mt-6 flex flex-col gap-4">
        {mode === 'crear' ? (
          <div className="flex flex-col gap-2">
            <Label htmlFor="name">Tu nombre</Label>
            <Input id="name" required maxLength={60} autoComplete="given-name" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
        ) : null}
        <div className="flex flex-col gap-2">
          <Label htmlFor="email">Correo</Label>
          <Input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="password">Contraseña</Label>
          <Input
            id="password"
            type="password"
            required
            minLength={8}
            autoComplete={mode === 'crear' ? 'new-password' : 'current-password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          {mode === 'crear' ? (
            <ul className="mt-1 space-y-1 text-xs">
              {REQUISITOS.map((r) => (
                <li key={r.texto} className={r.ok(password) ? 'text-green-600' : 'text-muted-foreground'}>
                  {r.ok(password) ? '✓' : '·'} {r.texto}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        <Button type="submit" disabled={busy} className="mt-2">
          {busy ? 'Un momento…' : mode === 'crear' ? 'Crear cuenta' : 'Entrar'}
        </Button>
      </form>
      <button
        type="button"
        className="mt-4 text-sm font-medium text-primary"
        onClick={() => setMode(mode === 'crear' ? 'entrar' : 'crear')}
      >
        {mode === 'crear' ? '¿Ya tienes cuenta? Entra' : '¿Nuevo aquí? Crea tu cuenta'}
      </button>
      {mode === 'entrar' ? (
        <button
          type="button"
          className="mt-2 text-sm font-medium text-primary"
          onClick={reenviar}
          disabled={resending}
        >
          {resending ? 'Reenviando…' : '¿No te llegó el correo? Reenviar confirmación'}
        </button>
      ) : null}
    </Card>
  )
}

/** Los errores de Supabase llegan en inglés. */
function traducir(message: string): string {
  if (/invalid login/i.test(message)) return 'Correo o contraseña incorrectos.'
  if (/already registered/i.test(message)) return 'Ese correo ya tiene cuenta. Entra con él.'
  if (/not confirmed/i.test(message)) return 'Confirma tu correo primero: revisa tu bandeja.'
  if (/rate limit|too many/i.test(message)) return 'Se mandaron muchos correos en poco tiempo. Espera unos minutos e intenta de nuevo.'
  if (/password/i.test(message)) return 'La contraseña debe tener al menos 8 caracteres.'
  return 'No pudimos entrar. Intenta de nuevo.'
}
