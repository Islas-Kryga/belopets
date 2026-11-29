import { notFound } from 'next/navigation'
import {
  ActividadScreen,
  AprobarScreen,
  BienvenidaScreen,
  EstadosScreen,
  IndexScreen,
  InicioScreen,
  PetsScreen,
  PupiScreen,
  TuScreen,
} from '@/features/borrador/screens'

const PATHS = ['', 'inicio', 'aprobar', 'aprobar/aprobado', 'pets', 'pupi', 'actividad', 'actividad/mes', 'tu', 'bienvenida', 'bienvenida/2', 'bienvenida/3', 'estados']

export function generateStaticParams() {
  return PATHS.map((p) => ({ pantalla: p ? p.split('/') : [] }))
}

export default async function BorradorPage({ params }: { params: Promise<{ pantalla?: string[] }> }) {
  const path = (await params).pantalla?.join('/') ?? ''
  switch (path) {
    case '': return <IndexScreen />
    case 'inicio': return <InicioScreen />
    case 'aprobar': return <AprobarScreen />
    case 'aprobar/aprobado': return <AprobarScreen initial="aprobado" />
    case 'pets': return <PetsScreen />
    case 'pupi': return <PupiScreen />
    case 'actividad': return <ActividadScreen tab="recibos" />
    case 'actividad/mes': return <ActividadScreen tab="mes" />
    case 'tu': return <TuScreen />
    case 'bienvenida': return <BienvenidaScreen step={1} />
    case 'bienvenida/2': return <BienvenidaScreen step={2} />
    case 'bienvenida/3': return <BienvenidaScreen step={3} />
    case 'estados': return <EstadosScreen />
    default: notFound()
  }
}
