'use client'

import { useRouter } from 'next/navigation'
import type { TorneoAdmin } from '@/lib/admin/datos'

// Desplegable de torneo en la barra de arriba. Cambia ?torneo= en la URL.
export function SelectorTorneo({ torneos, actual, ruta }: { torneos: TorneoAdmin[]; actual: TorneoAdmin | null; ruta: string }) {
  const router = useRouter()
  if (torneos.length === 0) return null
  return (
    <select className="ctrl" aria-label="Torneo" style={{ maxWidth: 240, minHeight: 38 }}
      value={actual?.id ?? ''} onChange={e => router.push(`${ruta}?torneo=${e.target.value}`)}>
      {torneos.map(t => <option key={t.id} value={t.id}>{t.nombre}{t.activo ? '' : ' (no activo)'}</option>)}
    </select>
  )
}
