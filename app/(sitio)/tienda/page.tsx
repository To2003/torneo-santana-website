import { getProductos, getEstadoTienda } from '@/lib/datos'
import { TiendaCatalogo } from '@/components/tienda/tienda-catalogo'
import { EncabezadoPagina } from '@/components/tv/encabezado-pagina'

export const metadata = {
  title: 'Tienda | Torneo Santana',
  description: 'Productos oficiales del Torneo Santana de vóley.',
}

export default async function TiendaPage() {
  const [productos, tiendaAbierta] = await Promise.all([getProductos(), getEstadoTienda()])

  return (
    <>
      <EncabezadoPagina titulo="Tienda" bajada="Productos oficiales del Torneo Santana. Elegí, sumá al carrito y lo pedís por WhatsApp." />
      <div className="tv-wrap" style={{ paddingTop: 30, paddingBottom: 56 }}>
        {!tiendaAbierta ? (
          <div className="tv-vacio" style={{ maxWidth: 520, margin: '20px auto' }}>
            <h2 className="tv-h2" style={{ fontSize: 34 }}>Tienda cerrada por ahora</h2>
            <p style={{ margin: 0 }}>Estamos actualizando la tienda. Volvé a pasar en un rato.</p>
          </div>
        ) : productos.length === 0 ? (
          <p className="tv-vacio">Todavía no hay productos cargados.</p>
        ) : (
          <TiendaCatalogo productos={productos} />
        )}
      </div>
    </>
  )
}
