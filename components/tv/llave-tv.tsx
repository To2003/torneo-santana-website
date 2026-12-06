import Link from 'next/link'
import { Escudo } from '@/components/tv/escudo'
import type { CruceLlave, Llave, ParticipanteCruce, RondaLlave } from '@/lib/types'

// Llave de playoff como gráfico de transmisión: una columna por ronda (en el
// celular, una debajo de la otra), cada partido con el número de siembra, el
// ganador en amarillo y la final con borde dorado. Los nombres largos se cortan
// con puntos suspensivos: nunca se enciman ni empujan el ancho.
export function LlaveTV({ llave }: { llave: Llave }) {
  // Si toda una ronda es de "pasa directo" (por ejemplo, cuartos con 4 equipos), no se muestra
  const rondas = llave.rondas.filter(r => !r.cruces.every(c => c.local.libre || c.visitante.libre))
  const puestos = llave.puestos.filter(r => r.cruces.some(c => c.local.equipo || c.visitante.equipo))

  return (
    <div>
      <div className="tv-llave" style={{ ['--rondas' as string]: rondas.length }}>
        {rondas.map((ronda, i) => <Ronda key={ronda.nombre} ronda={ronda} siguiente={rondas[i + 1]?.nombre} />)}
      </div>

      {puestos.length > 0 && (
        <details className="tv-puestos" style={{ marginTop: 18 }}>
          <summary className="tv-h3" style={{ cursor: 'pointer', minHeight: 44, display: 'flex', alignItems: 'center' }}>Partidos por el 5° puesto</summary>
          <div className="tv-llave" style={{ ['--rondas' as string]: puestos.length, marginTop: 10 }}>
            {puestos.map(r => <Ronda key={r.nombre} ronda={r} />)}
          </div>
        </details>
      )}

      {llave.clasificacion.length > 0 && (
        <div style={{ marginTop: 18 }}>
          <h3 className="tv-h3">Posiciones finales</h3>
          <ol className="tv-podio" style={{ listStyle: 'none', padding: 0, margin: 0 }}>
            {llave.clasificacion.map(({ puesto, equipo }) => (
              <li key={equipo.id}><b style={{ color: puesto === 1 ? 'var(--tv-gold)' : 'var(--tv-ink)' }}>{puesto}°</b> <Link href={`/equipos/${equipo.slug}`}>{equipo.nombre}</Link></li>
            ))}
          </ol>
        </div>
      )}
    </div>
  )
}

function Ronda({ ronda, siguiente }: { ronda: RondaLlave; siguiente?: string }) {
  return (
    <section className="ronda" aria-label={ronda.nombre}>
      {ronda.cruces.map((cruce, i) => (
        <div key={cruce.id}>
          {/* En la columna de la final, el tercer puesto lleva su propio título */}
          {i === 0 && <h3 className="tv-h3">{ronda.nombre}</h3>}
          {cruce.id === 't' && <h3 className="tv-h3" style={{ marginTop: 22 }}>Tercer puesto</h3>}
          <Cruce cruce={cruce} siguiente={siguiente} />
        </div>
      ))}
    </section>
  )
}

function Cruce({ cruce, siguiente }: { cruce: CruceLlave; siguiente?: string }) {
  const { partido, local, visitante } = cruce
  const libre = local.libre || visitante.libre
  const detalle = libre ? 'Libre' : partido ? `Fecha ${partido.fecha}` : local.equipo && visitante.equipo ? 'A confirmar' : ''
  return (
    <article className={`tv-cruce${cruce.id === 'f' ? ' final' : ''}`}>
      <div className="tp"><span className="tv-corta">{cruce.titulo}</span><span>{detalle}</span></div>
      {!local.libre && <Lado p={local} cruce={cruce} />}
      {!visitante.libre && <Lado p={visitante} cruce={cruce} />}
      {libre && <div className="bye">Pasa directo{siguiente ? ` a ${siguiente.toLowerCase()}` : ''}</div>}
    </article>
  )
}

function Lado({ p, cruce }: { p: ParticipanteCruce; cruce: CruceLlave }) {
  if (!p.equipo) {
    return (
      <div className="ln espera">
        <span className="s" />
        <span className="tv-escudo" style={{ width: 26, height: 26, background: 'transparent', boxShadow: 'inset 0 0 0 1px var(--tv-line)' }} aria-hidden="true" />
        <span className="nm">{p.origen}</span>
        <b aria-hidden="true">–</b>
      </div>
    )
  }
  const gana = cruce.ganadorId === p.equipo.id
  const hayGanador = Boolean(cruce.ganadorId)
  const libre = cruce.local.libre || cruce.visitante.libre
  return (
    <div className={`ln${gana || libre ? ' gana' : hayGanador ? ' pierde' : ''}`}>
      <span className="s">{p.semilla ? `${p.semilla}°` : ''}</span>
      <Escudo equipo={p.equipo} tamano={26} />
      <Link href={`/equipos/${p.equipo.slug}`} className="nm" title={p.equipo.nombre}>{p.equipo.nombre}</Link>
      <b aria-label={p.sets !== undefined ? `${p.sets} sets` : undefined}>{libre ? '–' : p.sets ?? '–'}</b>
    </div>
  )
}
