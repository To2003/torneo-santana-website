import { EncabezadoPagina } from '@/components/tv/encabezado-pagina'
import { SelectorTablas } from '@/components/tv/selector-tablas'
import { getNombreGrupoVisible, getPestanasTablas, getResumenPortada } from '@/lib/datos'

export const metadata = {
  title: 'Tablas | Torneo Santana',
  description: 'Tablas de zonas, Copa de Oro y Copa de Plata, y llaves de playoff del Torneo Santana de vóley.',
}

export default async function TablasPage() {
  const [pestanas, grupo, resumen] = await Promise.all([getPestanasTablas(), getNombreGrupoVisible(), getResumenPortada()])
  const bajada = [grupo, resumen.ultimos ? `actualizado al final de la fecha ${resumen.ultimos.fecha}` : null].filter(Boolean).join(' · ')

  return (
    <>
      <EncabezadoPagina titulo="Tablas" bajada={bajada || undefined} />
      <div className="tv-wrap" style={{ paddingTop: 30, paddingBottom: 56 }}>
        <SelectorTablas pestanas={pestanas} />
      </div>
    </>
  )
}
