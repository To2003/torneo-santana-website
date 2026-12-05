import Link from 'next/link'
import { Github, Globe, Linkedin } from 'lucide-react'

// Pie: corto y sobrio, con la tarjeta de quien hizo el sitio a la derecha
// (la misma del pie anterior al rediseño, con los mismos links) y el copyright
export function Pie({ direccion }: { direccion?: string }) {
  return (
    <footer className="tv-pie">
      <div className="tv-wrap">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <span>Torneo Santana · vóley mixto amateur{direccion ? ` · ${direccion.split(',')[0]}` : ''}</span>
          <nav aria-label="Pie" style={{ display: 'flex', flexWrap: 'wrap', gap: '0 18px' }}>
            <Link href="/tablas">Tablas</Link>
            <Link href="/fixture">Fixture</Link>
            <Link href="/equipos">Equipos</Link>
          </nav>
        </div>
        <div className="tv-firma">
          <span className="quien"><small>Web design by</small><b>Tomás Aguilar</b></span>
          <span className="redes">
            <a href="https://github.com/To2003" target="_blank" rel="noopener noreferrer" title="GitHub" aria-label="GitHub de Tomás Aguilar"><Github className="h-4 w-4" aria-hidden="true" /></a>
            <a href="https://www.linkedin.com/in/tomas-aguilar-dev" target="_blank" rel="noopener noreferrer" title="LinkedIn" aria-label="LinkedIn de Tomás Aguilar"><Linkedin className="h-4 w-4" aria-hidden="true" /></a>
            <a href="https://tomas-aguilar-portolio.vercel.app" target="_blank" rel="noopener noreferrer" title="Portfolio" aria-label="Portfolio de Tomás Aguilar"><Globe className="h-4 w-4" aria-hidden="true" /></a>
          </span>
        </div>
      </div>
      <div className="tv-wrap"><p className="tv-copy" style={{ width: '100%' }}>© {new Date().getFullYear()} Torneo Santana</p></div>
    </footer>
  )
}
