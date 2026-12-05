'use client'

import { useEffect, useState } from 'react'
import { Marcador } from '@/components/tv/marcador'
import { Escudo } from '@/components/tv/escudo'
import { DIAS } from '@/lib/horarios/esquema'
import type { FechaDelFixture } from '@/lib/datos'
import type { Equipo } from '@/lib/types'

function diaLargo(iso: string) {
  const d = new Date(`${iso}T12:00:00Z`)
  return `${DIAS[d.getUTCDay()]} ${d.getUTCDate()}/${d.getUTCMonth() + 1}`
}

// Fixture: fechas como encabezados ("Fecha 9 · sábado 16/1"), partidos con el
// marcador, "Libre" atenuado y filtro por torneo con el mismo selector de
// paralelogramos de /tablas (la selección queda en la URL: ?torneo=…).
export function FixtureTV({ fechas, torneos, equipos }: { fechas: FechaDelFixture[]; torneos: { id: string; titulo: string }[]; equipos: Equipo[] }) {
  const [torneo, setTorneo] = useState<string>('todos')
  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get('torneo')
    // eslint-disable-next-line react-hooks/set-state-in-effect -- se lee la URL una sola vez, al montar
    if (t && torneos.some(x => x.id === t)) setTorneo(t)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  function elegir(id: string) {
    setTorneo(id)
    const url = new URL(window.location.href)
    if (id === 'todos') url.searchParams.delete('torneo')
    else url.searchParams.set('torneo', id)
    window.history.replaceState(null, '', url)
  }

  const eq = new Map(equipos.map(e => [e.id, e]))
  const filtradas = fechas
    .map(f => ({
      ...f,
      partidos: torneo === 'todos' ? f.partidos : f.partidos.filter(p => String(p.torneoId) === torneo),
      libres: torneo === 'todos' ? f.libres : f.libres.filter(l => String(l.torneoId) === torneo),
    }))
    .filter(f => f.partidos.length || f.libres.length)

  // Orden: la próxima fecha a jugar primero, después las jugadas (de la más
  // reciente a la más vieja) y al final las que todavía no llegaron
  const jugada = (f: FechaDelFixture) => f.partidos.length > 0 && f.partidos.every(p => p.jugado)
  const pendientes = filtradas.filter(f => !jugada(f))
  const orden = [...pendientes.slice(0, 1), ...filtradas.filter(jugada).reverse(), ...pendientes.slice(1)]

  const opciones = [{ id: 'todos', titulo: 'Todos' }, ...torneos]
  return (
    <div>
      {torneos.length > 1 && (
        <div className="tv-sel1" role="radiogroup" aria-label="Torneo">
          {opciones.map(o => (
            <button key={o.id} type="button" role="radio" aria-checked={torneo === o.id} aria-selected={torneo === o.id} onClick={() => elegir(o.id)}>{o.titulo}</button>
          ))}
        </div>
      )}
      {orden.length === 0 && <p className="tv-vacio" style={{ marginTop: 24 }}>Todavía no hay fechas cargadas.</p>}
      {orden.map(f => {
        const horas = [...new Set(f.partidos.map(p => p.hora || ''))]
        return (
          <section key={f.numero} className="tv-fecha" aria-label={`Fecha ${f.numero}`}>
            <header>
              <h2>Fecha {f.numero}{f.dia ? <span style={{ color: 'var(--tv-muted)' }}> · {diaLargo(f.dia)}</span> : null}</h2>
              <span className="meta">{jugada(f) ? 'Jugada' : f.partidos.some(p => p.jugado) ? 'En juego' : 'Por jugar'}</span>
              {f.linkVideo && <a className="tv-enlace" href={f.linkVideo} target="_blank" rel="noopener noreferrer" style={{ marginLeft: 'auto' }}>Ver el video de la fecha</a>}
            </header>
            {horas.map(h => (
              <div key={h || 'sin-hora'}>
                {h && horas.length > 0 && <div className="tv-hora">{h}</div>}
                {f.partidos.filter(p => (p.hora || '') === h).map(p => {
                  const local = eq.get(p.equipoLocal)
                  const visitante = eq.get(p.equipoVisitante)
                  if (!local || !visitante) return null
                  return (
                    <div key={p.id}>
                      <Marcador local={local} visitante={visitante} sl={p.jugado ? p.setsLocal : undefined} sv={p.jugado ? p.setsVisitante : undefined} />
                      {p.mvp && <div className="tv-marcador-extra"><span>MVP: <b style={{ color: 'var(--tv-ink)' }}>{p.mvp}</b></span></div>}
                    </div>
                  )
                })}
              </div>
            ))}
            {f.libres.map(l => (
              <div key={l.equipo.id} className="tv-libre"><Escudo equipo={l.equipo} tamano={22} /> Libre: {l.equipo.nombre}</div>
            ))}
          </section>
        )
      })}
    </div>
  )
}
