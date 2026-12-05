import Link from 'next/link'
import { EncabezadoPagina } from '@/components/tv/encabezado-pagina'
import { Escudo } from '@/components/tv/escudo'
import { Estrellas } from '@/components/shared/estrellas'
import { SelectorTemporada } from '@/components/tv/selector-temporada'
import { BloqueArranca } from '@/components/tv/arranca'
import { getArranque, getEquipos, getOpcionesTemporada, getTemporadaDePagina } from '@/lib/datos'

export const metadata = {
  title: 'Equipos | Torneo Santana',
  description: 'Todos los equipos del Torneo Santana de vóley.',
}

export default async function EquiposPage({ searchParams }: { searchParams: Promise<{ temporada?: string }> }) {
  const { temporada: pedida } = await searchParams
  const [grupo, opciones] = await Promise.all([getTemporadaDePagina(pedida, 'inscripciones'), getOpcionesTemporada()])
  const opcion = opciones.find(o => o.grupo === grupo)
  const [equipos, arranque] = await Promise.all([
    getEquipos(grupo),
    grupo && (!opcion || opcion.inscripciones === 0) ? getArranque(grupo) : Promise.resolve(null),
  ])
  const orden = [...equipos].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))

  return (
    <>
      <EncabezadoPagina titulo="Equipos" bajada={[grupo, `${equipos.length} equipos`].filter(Boolean).join(' · ')} />
      <div className="tv-wrap" style={{ paddingTop: 30, paddingBottom: 56 }}>
        <SelectorTemporada opciones={opciones} actual={grupo} ruta="/equipos" necesita="inscripciones" />
        {arranque ? <BloqueArranca arranque={arranque} /> : orden.length === 0 ? <p className="tv-vacio">Todavía no hay equipos.</p> : (
          <ul className="tv-grilla" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
            {orden.map(e => (
              <li key={e.id}>
                <Link href={`/equipos/${e.slug}`} className="tv-tarjeta-eq" style={{ ['--color-equipo' as string]: e.colorPrimario }}>
                  <Escudo equipo={e} tamano={52} />
                  <span style={{ minWidth: 0 }}>
                    <strong>{e.nombre}</strong>
                    {e.titulos?.length ? <span><Estrellas titulos={e.titulos} dentroDeEnlace /> {e.titulos.length === 1 ? 'Campeón' : `${e.titulos.length} títulos`}</span>
                      : e.jugadores.length ? <span>{e.jugadores.length} jugadores</span> : null}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  )
}
