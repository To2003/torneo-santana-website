import Link from 'next/link'

// Pie: corto y sobrio
export function Pie({ direccion }: { direccion?: string }) {
  return (
    <footer className="tv-pie">
      <div className="tv-wrap">
        <span>Torneo Santana · vóley mixto amateur{direccion ? ` · ${direccion.split(',')[0]}` : ''}</span>
        <nav aria-label="Pie" style={{ display: 'flex', flexWrap: 'wrap', gap: '0 18px' }}>
          <Link href="/tablas">Tablas</Link>
          <Link href="/fixture">Fixture</Link>
          <Link href="/equipos">Equipos</Link>
          <a href="https://tomas-aguilar-portolio.vercel.app" target="_blank" rel="noopener noreferrer">Sitio: Tomás Aguilar</a>
        </nav>
      </div>
    </footer>
  )
}
