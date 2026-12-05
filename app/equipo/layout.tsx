import type { Metadata, Viewport } from 'next'
import { Barlow_Condensed, Inter } from 'next/font/google'
import './capitan.css'

const barlow = Barlow_Condensed({ subsets: ['latin'], weight: ['600', '700'], variable: '--font-barlow' })
const inter = Inter({ subsets: ['latin'], variable: '--font-inter' })

// Página privada del capitán: nunca indexable, sin Referer (lo pone proxy.ts)
// y sin analytics (este layout no incluye el de Vercel).
export const metadata: Metadata = {
  title: 'Cuenta del equipo · Torneo Santana',
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
  referrer: 'no-referrer',
}

export const viewport: Viewport = { themeColor: '#16293C' }

export default function EquipoLayout({ children }: { children: React.ReactNode }) {
  return <div className={`cap ${barlow.variable} ${inter.variable}`}>{children}</div>
}
