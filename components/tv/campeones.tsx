import Link from 'next/link'
import { Escudo } from '@/components/tv/escudo'
import type { Equipo } from '@/lib/types'

// Banda de campeones con la franja diagonal
export function BandaCampeones({ titulo, campeones }: { titulo: string; campeones: { torneo: string; equipo: Equipo }[] }) {
  if (campeones.length === 0) return null
  return (
    <section className="tv-campeones" aria-label={titulo}>
      <span className="tv-franja" aria-hidden="true" />
      <div className="tv-wrap">
        <h2 className="tv-cond">{titulo}</h2>
        {campeones.map(c => (
          <Link key={c.torneo} href={`/equipos/${c.equipo.slug}`} className="tv-campeon">
            <Escudo equipo={c.equipo} tamano={60} />
            <span style={{ minWidth: 0 }}><strong>{c.equipo.nombre}</strong><span>{c.torneo}</span></span>
          </Link>
        ))}
      </div>
    </section>
  )
}

// Cartel de campeones (en el hero, cuando no hay próximas jornadas)
export function CartelCampeones({ titulo, campeones }: { titulo: string; campeones: { torneo: string; equipo: Equipo }[] }) {
  return (
    <div className="tv-cartel" role="region" aria-label={titulo}>
      <div className="top"><span>{titulo}</span></div>
      {campeones.map((c, i) => (
        <Link key={c.torneo} href={`/equipos/${c.equipo.slug}`} className="fila" style={{ ['--i' as string]: i }}>
          <div className="d" style={{ display: 'grid', placeItems: 'center' }}><Escudo equipo={c.equipo} tamano={52} /></div>
          <div style={{ minWidth: 0 }}><strong>{c.equipo.nombre}</strong><span>Campeón {c.torneo}</span></div>
          <span className="tv-estrella" aria-hidden="true" style={{ fontSize: 26 }}>★</span>
        </Link>
      ))}
    </div>
  )
}
