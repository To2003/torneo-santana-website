import type { ReactNode } from 'react'
import { fechaLarga, type TextosSitio } from '@/lib/sitio'

// "Temporada 2026" → ["Temporada", "2026"]; "Verano 2027" → ["Verano", "2027"]
function dosLineas(texto: string): [string, string | null] {
  const m = texto.trim().match(/^(.*\S)\s+(\d{4})$/)
  return m ? [m[1], m[2]] : [texto, null]
}

// Hero de la portada: título enorme en dos líneas, la descripción y, a la
// derecha, el cartel (próximas jornadas o, si no hay, campeones / última fecha).
// Las franjas viven detrás del cartel: nunca cruzan el título.
export function HeroPortada({ textos, cartel }: { textos: TextosSitio; cartel?: ReactNode }) {
  const [linea1, linea2] = dosLineas(textos.temporada)
  const inicio = fechaLarga(textos.fecha_inicio)
  return (
    <section className="tv-hero">
      <span className="tv-franja" aria-hidden="true" />
      <div className="tv-wrap">
        <div className="col-titulo">
          <h1 style={{ ['--largo' as string]: Math.max(4, ...`${linea1} ${linea2 ?? ''}`.split(/\s+/).map(w => w.length)) }}>{linea1}{linea2 && <span>{linea2}</span>}</h1>
          <p className="bajada"><strong style={{ color: 'var(--tv-ink)' }}>{textos.titulo}.</strong> {textos.descripcion}</p>
          <p className="datos">
            {(inicio || textos.fecha_fin_texto) && <span>{[inicio ? `Desde el ${inicio}` : null, textos.fecha_fin_texto].filter(Boolean).join(' · ')}</span>}
            <span>{textos.direccion}</span>
          </p>
        </div>
        <div className="col-cartel">
          <span className="tv-franja" aria-hidden="true" />
          {cartel}
        </div>
      </div>
    </section>
  )
}
