import Link from 'next/link'
import '@/styles/transmision.css'

// 404 genérico para todo el sitio. En /equipo/[token] es a propósito el mismo
// mensaje: no da ninguna pista de si un token existe o no.
// Mismos tokens y tipografía del sitio, sin franjas.
export default function NoEncontrada() {
  return (
    <div className="tv" style={{ minHeight: '100vh' }}>
      <main className="tv-wrap" style={{ flex: 1, display: 'grid', placeItems: 'center', textAlign: 'center', paddingBlock: 48 }}>
        <div>
          <p className="tv-cond" style={{ fontSize: 'clamp(96px, 22vw, 180px)', lineHeight: .85, margin: 0, color: 'var(--tv-gold)' }}>404</p>
          <h1 className="tv-cond" style={{ fontSize: 'clamp(32px, 6vw, 48px)', lineHeight: 1, margin: '10px 0 12px' }}>No encontramos esta página</h1>
          <p className="tv-muted" style={{ margin: '0 0 22px' }}>Puede que el link esté mal escrito o que ya no exista.</p>
          <Link href="/" className="tv-btn">Ir al inicio</Link>
        </div>
      </main>
    </div>
  )
}
