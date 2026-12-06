import Link from 'next/link'
import { fechaCortaConDia } from '@/lib/horarios/esquema'
import type { OpcionTemporada } from '@/lib/datos'

// Selector de temporada de /tablas, /fixture y /equipos: links (?temporada=…),
// así cada temporada tiene su URL. Las que todavía no tienen nada para esta
// página llevan el aviso "Arranca…".
export function SelectorTemporada({ opciones, actual, ruta, necesita }: {
  opciones: OpcionTemporada[]
  actual: string | null
  ruta: string
  necesita: 'partidos' | 'inscripciones'
}) {
  if (opciones.length < 2) return null
  return (
    <nav className="tv-temporadas" aria-label="Temporada">
      <span className="tv-muted">Temporada</span>
      {opciones.map(o => {
        const vacia = necesita === 'partidos' ? o.partidos === 0 : o.inscripciones === 0
        return (
          <Link key={o.grupo} href={`${ruta}?temporada=${encodeURIComponent(o.grupo)}`} aria-current={o.grupo === actual ? 'page' : undefined}>
            {o.grupo}{vacia && <small> · {o.arranca ? `arranca el ${fechaCortaConDia(o.arranca)}` : 'arranca pronto'}</small>}
          </Link>
        )
      })}
    </nav>
  )
}
