import { notFound } from 'next/navigation'
import Link from 'next/link'
import type { Metadata } from 'next'
import { getEquipoBySlug, getEquipos, getPartidosEquipo, getPlantelConEstadisticas, getResumenEquipo, getSanciones, getTemporadaDelEquipo, seccionVisible } from '@/lib/datos'
import { Escudo } from '@/components/tv/escudo'
import { Marcador } from '@/components/tv/marcador'
import { Estrellas } from '@/components/shared/estrellas'
import { SancionesTV } from '@/components/tv/sanciones'

interface Props {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const equipo = await getEquipoBySlug(slug)
  if (!equipo) return { title: 'Equipo no encontrado | Torneo Santana' }
  return { title: `${equipo.nombre} | Torneo Santana`, description: `Plantel, resultados y próximos partidos de ${equipo.nombre} en el Torneo Santana.` }
}

export async function generateStaticParams() {
  const equipos = await getEquipos()
  return equipos.map(equipo => ({ slug: equipo.slug }))
}

// Ficha del equipo: escudo grande, nombre en Barlow, estrellas de campeón, sus
// números en la tabla, plantel, próximos partidos, resultados y sanciones
export default async function EquipoDetallePage({ params }: Props) {
  const { slug } = await params
  const equipo = await getEquipoBySlug(slug)
  if (!equipo) notFound()
  // La ficha muestra la temporada visible más reciente donde juega el equipo
  const temporada = await getTemporadaDelEquipo(equipo.id)

  const [equipos, partidos, resumen, plantel, sanciones, verSanciones] = await Promise.all([
    getEquipos(temporada),
    getPartidosEquipo(equipo.id),
    getResumenEquipo(equipo.id),
    getPlantelConEstadisticas(equipo),
    getSanciones(temporada),
    seccionVisible('sanciones'),
  ])
  const eq = new Map(equipos.map(e => [e.id, e]))
  const jugados = partidos.filter(p => p.jugado).sort((a, b) => b.fecha - a.fecha)
  const proximos = partidos.filter(p => !p.jugado)
  const susSanciones = sanciones.filter(s => s.equipoId === equipo.id)

  return (
    <>
      <div className="tv-ph">
        <span className="tv-franja" aria-hidden="true" />
        <div className="tv-wrap">
          <div className="texto">
            <p style={{ margin: '0 0 14px' }}><Link href="/equipos" className="tv-enlace">← Todos los equipos</Link></p>
            <div className="tv-ficha">
              <Escudo equipo={equipo} tamano={112} prioridad />
              <div style={{ minWidth: 0 }}>
                <h1 style={{ overflowWrap: 'anywhere' }}>{equipo.nombre}</h1>
                {equipo.titulos?.length ? <p style={{ margin: '8px 0 0' }}><Estrellas titulos={equipo.titulos} /> {equipo.titulos.join(' · ')}</p> : null}
                {resumen && (
                  <>
                    <div className="tv-cifras">
                      <div><b>{resumen.pj}</b><span>Jugados</span></div>
                      <div><b>{resumen.pg}</b><span>Ganados</span></div>
                      <div><b>{resumen.pp}</b><span>Perdidos</span></div>
                      <div><b>{resumen.pts}</b><span>Puntos</span></div>
                    </div>
                    <p style={{ margin: '8px 0 0', fontSize: 13 }}>En {resumen.torneo}{temporada ? ` · ${temporada}` : ''}</p>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="tv-wrap tv-cols" style={{ paddingTop: 40 }}>
        <div>
          <h2 className="tv-h2">Plantel</h2>
          {plantel.length === 0 ? <p className="tv-vacio">La lista de buena fe todavía no está cargada.</p> : (
            <ul className="tv-plantel">
              {plantel.map((j, i) => (
                <li key={i}>
                  <span style={{ minWidth: 0 }}><b className="tv-corta" style={{ display: 'block' }}>{j.apodo || j.nombre}</b>{j.apodo && j.apodo !== j.nombre && <span className="tv-muted" style={{ fontSize: 13 }}>{j.nombre}</span>}</span>
                  <span style={{ fontSize: 13, textAlign: 'right', flex: 'none' }}>
                    {j.mvps > 0 && <span style={{ color: 'var(--tv-gold)', display: 'block', fontWeight: 700 }}>{j.mvps} MVP</span>}
                    {j.sanciones > 0 && <span style={{ color: 'var(--tv-neg)' }}>{j.sanciones} {j.sanciones === 1 ? 'sanción' : 'sanciones'}</span>}
                  </span>
                </li>
              ))}
            </ul>
          )}
          {verSanciones && <SancionesTV sanciones={susSanciones} />}
        </div>
        <div>
          {proximos.length > 0 && <>
            <h2 className="tv-h2">Próximos</h2>
            {proximos.slice(0, 4).map(p => {
              const l = eq.get(p.equipoLocal), v = eq.get(p.equipoVisitante)
              return l && v ? <div key={p.id}><div className="tv-hora">Fecha {p.fecha}{p.hora ? ` · ${p.hora}` : ''}</div><Marcador local={l} visitante={v} /></div> : null
            })}
          </>}
          <h2 className="tv-h2" style={{ marginTop: proximos.length ? 34 : 0 }}>Resultados</h2>
          {jugados.length === 0 ? <p className="tv-vacio">Todavía no jugó partidos.</p> : jugados.map(p => {
            const l = eq.get(p.equipoLocal), v = eq.get(p.equipoVisitante)
            return l && v ? <div key={p.id}><div className="tv-hora">Fecha {p.fecha}</div><Marcador local={l} visitante={v} sl={p.setsLocal} sv={p.setsVisitante} /></div> : null
          })}
        </div>
      </div>
      <div style={{ height: 56 }} />
    </>
  )
}
