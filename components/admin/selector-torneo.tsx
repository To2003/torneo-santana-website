'use client'

import { useRouter } from 'next/navigation'
import { useTransition } from 'react'
import type { TorneoAdmin } from '@/lib/admin/datos'
import { Spinner } from '@/components/admin/ui'

// Desplegable de torneo en la barra de arriba. Cambia ?torneo= en la URL y,
// mientras llega la pantalla del torneo nuevo, muestra que está cargando.
export function SelectorTorneo({ torneos, actual, ruta }: { torneos: TorneoAdmin[]; actual: TorneoAdmin | null; ruta: string }) {
  const router = useRouter()
  const [cargando, startTransition] = useTransition()
  if (torneos.length === 0) return null
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
      {cargando && <span className="hint" style={{ margin: 0, display: 'inline-flex', gap: 6, alignItems: 'center' }} role="status"><Spinner />Cargando…</span>}
      <select className="ctrl" aria-label="Torneo" style={{ maxWidth: 240, minHeight: 38 }} aria-busy={cargando || undefined}
        value={actual?.id ?? ''} onChange={e => { const id = e.target.value; startTransition(() => router.push(`${ruta}?torneo=${id}`)) }}>
        {torneos.map(t => <option key={t.id} value={t.id}>{t.nombre}{t.activo ? '' : ' (no activo)'}</option>)}
      </select>
    </span>
  )
}
