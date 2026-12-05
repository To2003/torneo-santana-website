import type { Sancion } from '@/lib/types'

// Sanciones vigentes, compactas, en el fondo oscuro
export function SancionesTV({ sanciones }: { sanciones: Sancion[] }) {
  if (sanciones.length === 0) return null
  return (
    <div style={{ marginTop: 28 }}>
      <h3 className="tv-h3">Sanciones</h3>
      <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
        {sanciones.map(s => (
          <li key={s.id} style={{ background: 'var(--tv-row)', padding: '10px 14px', display: 'flex', gap: 12, alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ minWidth: 0 }}>
              <b className="tv-cond" style={{ fontSize: 18, fontWeight: 800 }}>{s.equipoNombre}</b>
              <span className="tv-muted" style={{ display: 'block', fontSize: 13 }}>{[s.jugador, s.causa].filter(Boolean).join(' · ')}</span>
            </span>
            <span style={{ textAlign: 'right', fontSize: 13, flex: 'none' }}>
              {s.puntos > 0 && <b style={{ color: 'var(--tv-neg)', display: 'block' }}>−{s.puntos} {s.puntos === 1 ? 'punto' : 'puntos'}</b>}
              {s.fechasSuspension > 0 && <span className="tv-muted">{s.fechasSuspension} {s.fechasSuspension === 1 ? 'fecha' : 'fechas'} de suspensión</span>}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
