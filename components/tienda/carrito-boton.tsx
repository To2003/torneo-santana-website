'use client'

import { useState } from 'react'
import { ShoppingCart, Minus, Plus, Trash2, MessageCircle } from 'lucide-react'
import { useCart } from './cart-context'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetFooter,
  SheetTrigger
} from '@/components/ui/sheet'

const WHATSAPP_NUMERO = '5491162482927'

function formatearPrecio(n: number) {
  return `$${n.toLocaleString('es-AR')}`
}

export function CarritoBoton() {
  const [open, setOpen] = useState(false)
  const { items, cambiarCantidad, quitarItem, totalItems, totalPrecio } = useCart()

  const mensajeWhatsapp = () => {
    const lineas = items.map((item) => {
      const detalle = [item.talle && `Talle: ${item.talle}`, item.color && `Color: ${item.color}`]
        .filter(Boolean)
        .join(', ')
      return `- ${item.nombre}${detalle ? ` (${detalle})` : ''} x${item.cantidad} - ${formatearPrecio(item.precio * item.cantidad)}`
    }).join('\n')

    return `¡Hola! Quiero comprar:\n${lineas}\n\nTotal: ${formatearPrecio(totalPrecio)}`
  }

  const linkWhatsapp = `https://wa.me/${WHATSAPP_NUMERO}?text=${encodeURIComponent(mensajeWhatsapp())}`

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button
          type="button"
          className="relative flex h-11 w-11 items-center justify-center text-[var(--tv-ink)] transition-colors hover:text-[var(--tv-gold)]"
          aria-label="Ver carrito"
        >
          <ShoppingCart className="h-6 w-6" />
          {totalItems > 0 && (
            <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-[var(--tv-gold)] text-[10px] font-bold text-[var(--tv-night)]">
              {totalItems}
            </span>
          )}
        </button>
      </SheetTrigger>

      <SheetContent className="tv-hoja flex w-full flex-col sm:max-w-md">
        <SheetHeader>
          <SheetTitle className="text-[var(--tv-ink)]">Tu carrito</SheetTitle>
        </SheetHeader>

        {items.length === 0 ? (
          <div className="flex flex-1 items-center justify-center px-4 text-center text-sm text-[var(--tv-muted)]">
            Todavía no agregaste nada al carrito.
          </div>
        ) : (
          <>
            <div className="flex-1 space-y-3 overflow-y-auto px-4">
              {items.map((item) => (
                <div key={item.id} className="flex items-start gap-3 border border-[var(--tv-line)] bg-[var(--tv-row)] p-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{item.nombre}</p>
                    {(item.talle || item.color) && (
                      <p className="text-xs text-[var(--tv-muted)]">
                        {[item.talle && `Talle ${item.talle}`, item.color && `Color ${item.color}`].filter(Boolean).join(' · ')}
                      </p>
                    )}
                    <p className="mt-1 text-sm font-bold text-[var(--tv-gold)]">{formatearPrecio(item.precio)}</p>

                    <div className="mt-2 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => cambiarCantidad(item.id, item.cantidad - 1)}
                        className="flex h-11 w-11 items-center justify-center border border-[var(--tv-line)] hover:bg-[var(--tv-navy-2)]"
                        aria-label="Restar"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="w-6 text-center text-sm font-medium">{item.cantidad}</span>
                      <button
                        type="button"
                        onClick={() => cambiarCantidad(item.id, item.cantidad + 1)}
                        className="flex h-11 w-11 items-center justify-center border border-[var(--tv-line)] hover:bg-[var(--tv-navy-2)]"
                        aria-label="Sumar"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => quitarItem(item.id)}
                    aria-label="Quitar del carrito"
                    className="flex h-11 w-11 items-center justify-center text-[var(--tv-muted)] transition-colors hover:text-[var(--tv-neg)]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>

            <SheetFooter className="border-t border-[var(--tv-line)]">
              <div className="flex items-center justify-between text-base font-bold">
                <span>Total</span>
                <span>{formatearPrecio(totalPrecio)}</span>
              </div>
              <a
                href={linkWhatsapp}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setOpen(false)}
                className="tv-btn"
              >
                <MessageCircle className="h-4 w-4" />
                Confirmar compra por WhatsApp
              </a>
            </SheetFooter>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}
