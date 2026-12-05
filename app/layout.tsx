import type { Metadata, Viewport } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import './globals.css'

const _geist = Geist({ subsets: ['latin'] })
const _geistMono = Geist_Mono({ subsets: ['latin'] })

// URL base para los links absolutos de Open Graph. En Vercel se puede pisar con
// NEXT_PUBLIC_SITE_URL (por ejemplo, con un dominio propio).
const SITIO = process.env.NEXT_PUBLIC_SITE_URL || 'https://torneo-santana-website.vercel.app'

export const metadata: Metadata = {
  metadataBase: new URL(SITIO),
  title: 'Torneo Santana | Torneo de Voley',
  description: 'El torneo de voley más emocionante de la zona. Tabla de posiciones, fixture, equipos y resultados.',
  generator: 'v0.app',
  keywords: ['voley', 'volleyball', 'torneo', 'santana', 'deportes', 'equipos'],
  openGraph: {
    type: 'website',
    locale: 'es_AR',
    siteName: 'Torneo Santana',
    title: 'Torneo Santana | Torneo de Voley',
    description: 'Tablas de posiciones, fixture, equipos y resultados del Torneo Santana.',
  },
  icons: {
    icon: [
      {
        url: '/icon-light-32x32.png',
        media: '(prefers-color-scheme: light)',
      },
      {
        url: '/icon-dark-32x32.png',
        media: '(prefers-color-scheme: dark)',
      },
    ],
    apple: '/apple-icon.png',
  },
}

export const viewport: Viewport = {
  themeColor: '#0d2340',
}

// Layout raíz: solo html y body. El navbar, el pie, el carrito, el
// auto-refresco y Analytics van en app/(sitio)/layout.tsx, para que el panel
// (/admin) y la página del capitán (/equipo/[token]) no los hereden.
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="es" className="bg-background">
      <body className="font-sans antialiased min-h-screen flex flex-col">
        {children}
      </body>
    </html>
  )
}
