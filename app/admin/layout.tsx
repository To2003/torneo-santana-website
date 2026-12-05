import type { Metadata, Viewport } from 'next'
import { Barlow_Condensed, Inter } from 'next/font/google'
import { ProveedorAvisos } from '@/components/admin/ui'
import './admin.css'

const barlow = Barlow_Condensed({ subsets: ['latin'], weight: ['500', '600', '700'], variable: '--font-barlow' })
const inter = Inter({ subsets: ['latin'], variable: '--font-inter' })

export const metadata: Metadata = {
  title: 'Panel · Torneo Santana',
  robots: { index: false, follow: false, nocache: true },
}

export const viewport: Viewport = {
  themeColor: '#0d2340',
}

// El panel nunca cachea: siempre muestra lo último de la base
export const dynamic = 'force-dynamic'

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`adm ${barlow.variable} ${inter.variable}`}>
      <ProveedorAvisos>{children}</ProveedorAvisos>
    </div>
  )
}
