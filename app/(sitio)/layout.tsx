import { Analytics } from '@vercel/analytics/next'
import { Navbar } from '@/components/layout/navbar'
import { Footer } from '@/components/layout/footer'
import { AutoRefresh } from '@/components/shared/auto-refresh'
import { CartProvider } from '@/components/tienda/cart-context'

// Layout del sitio público (todo menos /admin y /equipo/[token])
export default function SitioLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <AutoRefresh />
      <CartProvider>
        <Navbar />
        <main className="flex-1">
          {children}
        </main>
        <Footer />
      </CartProvider>
      {process.env.NODE_ENV === 'production' && <Analytics />}
    </>
  )
}
