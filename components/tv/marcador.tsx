import Link from 'next/link'
import { Escudo } from '@/components/tv/escudo'
import type { Equipo } from '@/lib/types'

// Marcador de partido: nombre de cada equipo, sus sets en bloques y el ganador
// en amarillo. Sin resultado todavía, "vs". Los nombres largos se cortan con
// puntos suspensivos (nunca empujan el ancho).
export function Marcador({ local, visitante, sl, sv }: { local: Equipo; visitante: Equipo; sl?: number; sv?: number }) {
  const jugado = sl !== undefined && sv !== undefined
  const ganaL = jugado && sl! > sv!
  const ganaV = jugado && sv! > sl!
  return (
    <div className="tv-marcador" role="group" aria-label={jugado ? `${local.nombre} ${sl}, ${visitante.nombre} ${sv}` : `${local.nombre} contra ${visitante.nombre}`}>
      <Link href={`/equipos/${local.slug}`} className={`eq${jugado && !ganaL ? ' pierde' : ''}`}>
        <Escudo equipo={local} tamano={28} /><span className="nm">{local.nombre}</span>
      </Link>
      {jugado
        ? <><span className={`n${ganaL ? ' gana' : ''}`} aria-hidden="true">{sl}</span><span className={`n${ganaV ? ' gana' : ''}`} aria-hidden="true">{sv}</span></>
        : <><span className="n vs" aria-hidden="true">v</span><span className="n vs" aria-hidden="true">s</span></>}
      <Link href={`/equipos/${visitante.slug}`} className={`eq v${jugado && !ganaV ? ' pierde' : ''}`}>
        <Escudo equipo={visitante} tamano={28} /><span className="nm">{visitante.nombre}</span>
      </Link>
    </div>
  )
}
