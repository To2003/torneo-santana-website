import { EncabezadoPagina } from '@/components/tv/encabezado-pagina'
import { FixtureTV } from '@/components/tv/fixture-tv'
import { SelectorTemporada } from '@/components/tv/selector-temporada'
import { BloqueArranca } from '@/components/tv/arranca'
import { getArranque, getEquipos, getFixture, getOpcionesTemporada, getTemporadaDePagina } from '@/lib/datos'

export const metadata = {
  title: 'Fixture | Torneo Santana',
  description: 'Todos los partidos del Torneo Santana de vóley, fecha por fecha, con resultados.',
}

export default async function FixturePage({ searchParams }: { searchParams: Promise<{ temporada?: string }> }) {
  const { temporada: pedida } = await searchParams
  const [temporada, opciones] = await Promise.all([getTemporadaDePagina(pedida, 'partidos'), getOpcionesTemporada()])
  const opcion = opciones.find(o => o.grupo === temporada)
  const vacia = !opcion || opcion.partidos === 0
  const [{ fechas, torneos }, equipos, arranque] = await Promise.all([
    getFixture(temporada),
    getEquipos(temporada),
    vacia && temporada ? getArranque(temporada) : Promise.resolve(null),
  ])
  return (
    <>
      <EncabezadoPagina titulo="Fixture" bajada={[temporada, 'todos los partidos, fecha por fecha'].filter(Boolean).join(' · ')} />
      <div className="tv-wrap" style={{ paddingTop: 30, paddingBottom: 56 }}>
        <SelectorTemporada opciones={opciones} actual={temporada} ruta="/fixture" necesita="partidos" />
        {arranque ? <BloqueArranca arranque={arranque} /> : <FixtureTV fechas={fechas} torneos={torneos} equipos={equipos} />}
      </div>
    </>
  )
}
