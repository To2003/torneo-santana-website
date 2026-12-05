import type { Metadata, Viewport } from 'next'
import './capitan.css'

// Página privada del capitán: nunca indexable, sin Referer (lo pone proxy.ts)
// y sin analytics (este layout no incluye el de Vercel).
export const metadata: Metadata = {
  title: 'Cuenta del equipo · Torneo Santana',
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
  referrer: 'no-referrer',
}

// Las fuentes del sitio (Barlow Condensed e Inter) ya las carga el layout raíz
export const viewport: Viewport = { themeColor: '#0d2340' }

export default function EquipoLayout({ children }: { children: React.ReactNode }) {
  return <div className="cap">{children}</div>
}
