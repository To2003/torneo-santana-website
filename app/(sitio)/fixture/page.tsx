import { EncabezadoPagina } from '@/components/tv/encabezado-pagina'
import { FixtureTV } from '@/components/tv/fixture-tv'
import { getEquipos, getFixture, getNombreGrupoVisible } from '@/lib/datos'

export const metadata = {
  title: 'Fixture | Torneo Santana',
  description: 'Todos los partidos del Torneo Santana de vóley, fecha por fecha, con resultados.',
}

export default async function FixturePage() {
  const [{ fechas, torneos }, equipos, grupo] = await Promise.all([getFixture(), getEquipos(), getNombreGrupoVisible()])
  return (
    <>
      <EncabezadoPagina titulo="Fixture" bajada={[grupo, 'todos los partidos, fecha por fecha'].filter(Boolean).join(' · ')} />
      <div className="tv-wrap" style={{ paddingTop: 30, paddingBottom: 56 }}>
        <FixtureTV fechas={fechas} torneos={torneos} equipos={equipos} />
      </div>
    </>
  )
}
