'use client'

import { useMemo, useState } from 'react'
import { ProductoCard } from './producto-card'
import type { Producto } from '@/lib/types'

export function TiendaCatalogo({ productos }: { productos: Producto[] }) {
  const [filtro, setFiltro] = useState<string | null>(null)

  // Categorías tal cual aparecen en la hoja, sin duplicados. Si mañana
  // agregan una nueva ("Accesorios", etc.) aparece sola, sin tocar código
  const categorias = useMemo(() => {
    const vistas = new Set<string>()
    const lista: string[] = []
    productos.forEach((p) => {
      if (p.tipo && !vistas.has(p.tipo)) {
        vistas.add(p.tipo)
        lista.push(p.tipo)
      }
    })
    return lista
  }, [productos])

  const productosFiltrados = filtro ? productos.filter((p) => p.tipo === filtro) : productos

  const opciones = [{ id: null as string | null, titulo: 'Todos' }, ...categorias.map(c => ({ id: c as string | null, titulo: c }))]
  return (
    <div>
      {/* Con una sola categoría no hace falta mostrar filtros */}
      {categorias.length > 1 && (
        <div className="tv-sel1" role="radiogroup" aria-label="Categoría" style={{ marginBottom: 22 }}>
          {opciones.map(o => (
            <button key={o.titulo} type="button" role="radio" aria-checked={filtro === o.id} aria-selected={filtro === o.id} onClick={() => setFiltro(o.id)}>{o.titulo}</button>
          ))}
        </div>
      )}
      {productosFiltrados.length === 0 ? (
        <p className="tv-vacio">No hay productos en esta categoría.</p>
      ) : (
        <div className="tv-productos">
          {productosFiltrados.map(producto => <ProductoCard key={producto.id} producto={producto} />)}
        </div>
      )}
    </div>
  )
}
