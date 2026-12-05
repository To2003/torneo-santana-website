import { Analytics } from '@vercel/analytics/next'
import { Navbar } from '@/components/layout/navbar'
import { Footer } from '@/components/layout/footer'
import { AutoRefresh } from '@/components/shared/auto-refresh'
import { CartProvider } from '@/components/tienda/cart-context'
import { PopupSponsor, TiraSponsors } from '@/components/sponsors/sponsors'
import { getConfigPopupSponsors, getSponsorsActivos } from '@/lib/datos'

// Layout del sitio público (todo menos /admin y /equipo/[token])
export default async function SitioLayout({ children }: { children: React.ReactNode }) {
  const [sponsors, popup] = await Promise.all([getSponsorsActivos(), getConfigPopupSponsors()])
  return (
    <>
      <AutoRefresh />
      <CartProvider>
        <Navbar />
        <main className="flex-1">
          {children}
        </main>
        <TiraSponsors sponsors={sponsors.filter(s => s.nivel === 'tira')} />
        <Footer />
        <PopupSponsor sponsors={sponsors.filter(s => s.nivel === 'vip')} config={popup} />
      </CartProvider>
      {process.env.NODE_ENV === 'production' && <Analytics />}
    </>
  )
}
