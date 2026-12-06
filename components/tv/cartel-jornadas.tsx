import { DIAS_CORTOS, nombreCategoria, type Jornada } from '@/lib/horarios/esquema'

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
const fecha = (iso: string) => new Date(`${iso}T12:00:00Z`)

// Cartel "Próximas jornadas" (de proximas_jornadas(4)): día, hora, fecha,
// lugar y la etiqueta Masculino / Femenino / Mixto con colores distintos.
// Las filas aparecen una detrás de otra al cargar (--i, ver CSS).
export function CartelJornadas({ jornadas, lugarPorDefecto }: { jornadas: Jornada[]; lugarPorDefecto?: string }) {
  const meses = [...new Set(jornadas.map(j => MESES[fecha(j.dia).getUTCMonth()]))]
  return (
    <div className="tv-cartel" role="region" aria-label="Próximas jornadas">
      <div className="top"><span>Próximas jornadas</span><span>{meses.join(' · ')}</span></div>
      {jornadas.map((j, i) => {
        const d = fecha(j.dia)
        const cat = j.categoria ?? 'mixto'
        return (
          <div key={`${j.dia}-${j.torneo_id}-${i}`} className="fila" style={{ ['--i' as string]: i }}>
            <div className="d">{d.getUTCDate()}<small>{DIAS_CORTOS[d.getUTCDay()]}</small></div>
            <div style={{ minWidth: 0 }}>
              <strong>{j.hora ? `Desde ${j.hora.slice(0, 5)}` : 'Horario a confirmar'}</strong>
              <span>{[j.fecha_numero ? `Fecha ${j.fecha_numero}` : j.torneo, j.lugar || lugarPorDefecto, j.nota].filter(Boolean).join(' · ')}</span>
            </div>
            <span className={`tv-pill ${cat}`}>{nombreCategoria(cat)}</span>
          </div>
        )
      })}
    </div>
  )
}
