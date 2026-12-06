import { Analytics } from '@vercel/analytics/next'
import { AutoRefresh } from '@/components/shared/auto-refresh'
import { CartProvider } from '@/components/tienda/cart-context'
import { PopupSponsor, TiraSponsors } from '@/components/sponsors/sponsors'
import { Cabecera } from '@/components/tv/cabecera'
import { Cinta } from '@/components/tv/cinta'
import { Pie } from '@/components/tv/pie'
import { getCinta, getConfigPopupSponsors, getSponsorsActivos, getTextosSitio } from '@/lib/datos'
import '@/styles/transmision.css'

// Layout del sitio público (todo menos /admin y /equipo/[token]):
// cinta de resultados, encabezado, página, tira de sponsors y pie.
export default async function SitioLayout({ children }: { children: React.ReactNode }) {
  const [sponsors, popup, cinta, textos] = await Promise.all([getSponsorsActivos(), getConfigPopupSponsors(), getCinta(), getTextosSitio()])
  return (
    <div className="tv">
      <AutoRefresh />
      <CartProvider>
        {cinta && <Cinta etiqueta={cinta.etiqueta} items={cinta.items} />}
        <Cabecera />
        <main style={{ flex: 1 }}>
          {children}
        </main>
        <TiraSponsors sponsors={sponsors.filter(s => s.nivel === 'tira')} />
        <Pie direccion={textos.direccion} />
        <PopupSponsor sponsors={sponsors.filter(s => s.nivel === 'vip')} config={popup} />
      </CartProvider>
      {process.env.NODE_ENV === 'production' && <Analytics />}
    </div>
  )
}
