import { EncabezadoPagina } from '@/components/tv/encabezado-pagina'
import { SelectorTablas } from '@/components/tv/selector-tablas'
import { SelectorTemporada } from '@/components/tv/selector-temporada'
import { BloqueArranca } from '@/components/tv/arranca'
import { getArranque, getOpcionesTemporada, getPestanasTablas, getResumenPortada, getTemporadaDePagina } from '@/lib/datos'

export const metadata = {
  title: 'Tablas | Torneo Santana',
  description: 'Tablas de zonas, Copa de Oro y Copa de Plata, y llaves de playoff del Torneo Santana de vóley.',
}

export default async function TablasPage({ searchParams }: { searchParams: Promise<{ temporada?: string }> }) {
  const { temporada: pedida } = await searchParams
  // Sin ?temporada, la que elige la regla (nunca una vacía si hay otra con datos)
  const [temporada, opciones] = await Promise.all([getTemporadaDePagina(pedida, 'inscripciones'), getOpcionesTemporada()])
  const opcion = opciones.find(o => o.grupo === temporada)
  const vacia = !opcion || opcion.inscripciones === 0
  const [pestanas, resumen, arranque] = await Promise.all([
    getPestanasTablas(temporada),
    getResumenPortada(temporada),
    vacia && temporada ? getArranque(temporada) : Promise.resolve(null),
  ])
  const bajada = [temporada, resumen.ultimos ? `actualizado al final de la fecha ${resumen.ultimos.fecha}` : null].filter(Boolean).join(' · ')

  return (
    <>
      <EncabezadoPagina titulo="Tablas" bajada={bajada || undefined} />
      <div className="tv-wrap" style={{ paddingTop: 30, paddingBottom: 56 }}>
        <SelectorTemporada opciones={opciones} actual={temporada} ruta="/tablas" necesita="inscripciones" />
        {arranque ? <BloqueArranca arranque={arranque} /> : <SelectorTablas pestanas={pestanas} />}
      </div>
    </>
  )
}
