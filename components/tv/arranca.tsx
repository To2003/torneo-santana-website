import Link from 'next/link'
import { CartelJornadas } from '@/components/tv/cartel-jornadas'
import { Escudo } from '@/components/tv/escudo'
import { DIAS } from '@/lib/horarios/esquema'
import type { Arranque } from '@/lib/datos'

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
export function fechaArranque(iso: string | null): string | null {
  if (!iso) return null
  const d = new Date(`${iso}T12:00:00Z`)
  return `${DIAS[d.getUTCDay()]} ${d.getUTCDate()} de ${MESES[d.getUTCMonth()]}`
}

// "Arranca el <fecha>": la temporada que todavía no tiene partidos, con sus
// próximas jornadas (si tiene horarios) y los equipos inscriptos hasta ahora
export function BloqueArranca({ arranque, compacto }: { arranque: Arranque; compacto?: boolean }) {
  const cuando = fechaArranque(arranque.fecha)
  return (
    <section className="tv-arranca" aria-label={`${arranque.grupo}: arranca ${cuando ?? 'pronto'}`}>
      <div className="tv-cols">
        <div>
          <p className="tv-muted" style={{ margin: 0 }}>{arranque.grupo}</p>
          <h2 className="tv-h2" style={{ margin: '4px 0 10px' }}>{cuando ? `Arranca el ${cuando}` : 'Arranca pronto'}</h2>
          {arranque.equipos.length > 0 ? (
            <>
              <h3 className="tv-h3">{arranque.equipos.length} {arranque.equipos.length === 1 ? 'equipo inscripto' : 'equipos inscriptos'}</h3>
              <ul className="tv-inscriptos">
                {arranque.equipos.map(e => (
                  <li key={e.id}><Link href={`/equipos/${e.slug}`}><Escudo equipo={e} tamano={26} /><span className="tv-corta">{e.nombre}</span></Link></li>
                ))}
              </ul>
            </>
          ) : <p className="tv-muted" style={{ margin: 0 }}>Todavía no hay equipos inscriptos.</p>}
        </div>
        {!compacto && arranque.jornadas.length > 0 && <div><CartelJornadas jornadas={arranque.jornadas} /></div>}
      </div>
    </section>
  )
}
