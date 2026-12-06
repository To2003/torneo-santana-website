'use client'

import { useState } from 'react'
import { ShoppingCart, ImageOff } from 'lucide-react'
import { useCart } from './cart-context'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import type { Producto } from '@/lib/types'

function formatearPrecio(n: number) {
  return `$${n.toLocaleString('es-AR')}`
}

export function ProductoCard({ producto }: { producto: Producto }) {
  const { agregarItem } = useCart()
  const [imagenError, setImagenError] = useState(false)
  const [agregado, setAgregado] = useState(false)
  const [modalAbierto, setModalAbierto] = useState(false)
  const [talle, setTalle] = useState<string | undefined>(undefined)
  const [color, setColor] = useState<string | undefined>(undefined)

  const necesitaTalle = producto.talles.length > 0
  const necesitaColor = producto.colores.length > 0
  const necesitaOpciones = necesitaTalle || necesitaColor
  const puedeConfirmar = (!necesitaTalle || talle) && (!necesitaColor || color)

  const confirmarAgregado = () => {
    setAgregado(true)
    setTimeout(() => setAgregado(false), 1500)
  }

  const agregarSinOpciones = () => {
    agregarItem({
      id: producto.id,
      productoId: producto.id,
      nombre: producto.nombre,
      precio: producto.precio,
      imagen: producto.imagen
    })
    confirmarAgregado()
  }

  const handleAgregarClick = () => {
    if (necesitaOpciones) {
      setTalle(undefined)
      setColor(undefined)
      setModalAbierto(true)
      return
    }
    agregarSinOpciones()
  }

  const handleConfirmarModal = () => {
    if (!puedeConfirmar) return

    const idLinea = [producto.id, talle, color].filter(Boolean).join('-')
    agregarItem({
      id: idLinea,
      productoId: producto.id,
      nombre: producto.nombre,
      precio: producto.precio,
      imagen: producto.imagen,
      talle,
      color
    })

    setModalAbierto(false)
    confirmarAgregado()
  }

  return (
    <>
      <article className="tv-producto">
        <div className="img">
          {producto.imagen && !imagenError ? (
            // eslint-disable-next-line @next/next/no-img-element -- imágenes del Sheet o de Storage, de dominios variables
            <img src={producto.imagen} alt={producto.nombre} loading="lazy" referrerPolicy="no-referrer" onError={() => setImagenError(true)} />
          ) : (
            <ImageOff className="h-10 w-10 text-slate-400" aria-hidden="true" />
          )}
        </div>
        <div className="cuerpo">
          {producto.tipo && <span className="tipo">{producto.tipo}</span>}
          <h3>{producto.nombre}</h3>
          {producto.descripcion && <p className="tv-muted" style={{ margin: 0, fontSize: 14 }}>{producto.descripcion}</p>}
          <span className="precio">{formatearPrecio(producto.precio)}</span>
          <button type="button" onClick={handleAgregarClick} className="tv-btn" style={{ marginTop: 'auto' }} aria-live="polite">
            <ShoppingCart className="h-4 w-4" aria-hidden="true" />
            {agregado ? 'Agregado' : 'Agregar al carrito'}
          </button>
        </div>
      </article>

      {/* Talle y color antes de agregar */}
      <Dialog open={modalAbierto} onOpenChange={setModalAbierto}>
        <DialogContent className="tv-dialogo sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="tv-cond" style={{ fontSize: 26, fontWeight: 900 }}>{producto.nombre}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {necesitaTalle && (
              <div>
                <span className="tv-h3" id={`talle-${producto.id}`}>Talle</span>
                <div className="tv-opciones" role="group" aria-labelledby={`talle-${producto.id}`}>
                  {producto.talles.map(t => <button key={t} type="button" aria-pressed={talle === t} onClick={() => setTalle(t)}>{t}</button>)}
                </div>
              </div>
            )}
            {necesitaColor && (
              <div>
                <span className="tv-h3" id={`color-${producto.id}`}>Color</span>
                <div className="tv-opciones" role="group" aria-labelledby={`color-${producto.id}`}>
                  {producto.colores.map(c => <button key={c} type="button" aria-pressed={color === c} onClick={() => setColor(c)}>{c}</button>)}
                </div>
              </div>
            )}
          </div>
          <button type="button" onClick={handleConfirmarModal} disabled={!puedeConfirmar} className="tv-btn">
            <ShoppingCart className="h-4 w-4" aria-hidden="true" />
            Agregar al carrito
          </button>
        </DialogContent>
      </Dialog>
    </>
  )
}
