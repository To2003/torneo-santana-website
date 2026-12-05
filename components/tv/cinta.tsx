'use client'

import { useEffect, useRef, useState } from 'react'

export interface ItemCinta { id: string; local: string; visitante: string; marcador?: string; texto?: string }

// Cinta de resultados (arriba de todo). Si no entra en el ancho, se desplaza
// despacio (marquesina) y se pausa con el mouse encima o con el foco. Con
// prefers-reduced-motion queda quieta y con scroll horizontal (ver CSS).
export function Cinta({ etiqueta, items }: { etiqueta: string; items: ItemCinta[] }) {
  const pista = useRef<HTMLDivElement>(null)
  const riel = useRef<HTMLDivElement>(null)
  const lb = useRef<HTMLSpanElement>(null)
  const [corre, setCorre] = useState(false)

  useEffect(() => {
    function medir() {
      if (!pista.current || !riel.current) return
      const anchoEtiqueta = (lb.current?.offsetWidth ?? 140) + 12
      pista.current.style.setProperty('--cinta-lb', `${anchoEtiqueta}px`)
      const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      // Ancho de una sola copia (con marquesina, el riel tiene dos)
      const ancho = riel.current.scrollWidth / (riel.current.dataset.copias === '2' ? 2 : 1)
      const sobra = ancho > pista.current.clientWidth - anchoEtiqueta
      setCorre(sobra && !reducido)
      // ~60 px por segundo: se puede leer
      pista.current.style.setProperty('--cinta-dur', `${Math.max(20, ancho / 60)}s`)
    }
    medir()
    window.addEventListener('resize', medir)
    return () => window.removeEventListener('resize', medir)
  }, [items])

  const lista = (copia: boolean) => items.map(i => (
    <span key={(copia ? 'b' : 'a') + i.id} aria-hidden={copia || undefined}>
      {i.local}{i.marcador ? <b>{i.marcador}</b> : ' '}{i.visitante}{i.texto ? ` · ${i.texto}` : ''}
    </span>
  ))

  return (
    <div className={`tv-cinta${corre ? ' corre' : ''}`}>
      <span className="lb" ref={lb}>{etiqueta}</span>
      <div className="pista" ref={pista} tabIndex={0} aria-label={`${etiqueta}: ${items.map(i => `${i.local} ${i.marcador ?? 'contra'} ${i.visitante}`).join(', ')}`}>
        <div className="riel" ref={riel} data-copias={corre ? '2' : '1'}>
          {lista(false)}
          {corre && lista(true)}
        </div>
      </div>
    </div>
  )
}
