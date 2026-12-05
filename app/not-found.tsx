import Link from 'next/link'

// 404 genérico para todo el sitio. En /equipo/[token] es a propósito el mismo
// mensaje: no da ninguna pista de si un token existe o no.
export default function NoEncontrada() {
  return (
    <main style={{ minHeight: '70vh', display: 'grid', placeItems: 'center', padding: 24, textAlign: 'center', fontFamily: 'system-ui, sans-serif' }}>
      <div>
        <p style={{ fontSize: 56, fontWeight: 800, margin: 0, color: '#1a3a5c' }}>404</p>
        <h1 style={{ fontSize: 22, margin: '6px 0 10px', color: '#16293C' }}>No encontramos esta página</h1>
        <p style={{ color: '#5E7083', margin: '0 0 18px' }}>Puede que el link esté mal escrito o que ya no exista.</p>
        <Link href="/" style={{ color: '#E8833A', fontWeight: 600 }}>Ir al inicio</Link>
      </div>
    </main>
  )
}
