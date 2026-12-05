'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'

// Movimiento con propósito para el sitio público. Reglas:
// - con prefers-reduced-motion: reduce no se mueve nada;
// - sin JavaScript todo se ve (el HTML del servidor llega visible);
// - lo que ya está en pantalla al cargar no se esconde (sin parpadeo).

function reducido(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

// Aparece suave al entrar en pantalla, una sola vez
export function Aparecer({ children, className = '', retraso = 0 }: { children: ReactNode; className?: string; retraso?: number }) {
  const ref = useRef<HTMLDivElement>(null)
  const [estado, setEstado] = useState<'visible' | 'esperando' | 'entrando'>('visible')

  useEffect(() => {
    const el = ref.current
    if (!el || reducido() || !('IntersectionObserver' in window)) return
    // Si ya está a la vista al cargar, queda como está
    const r = el.getBoundingClientRect()
    if (r.top < window.innerHeight && r.bottom > 0) return
    // Se esconde recién en el cliente, y solo lo que está fuera de pantalla
    setEstado('esperando')
    const obs = new IntersectionObserver(entradas => {
      if (entradas.some(e => e.isIntersecting)) {
        setEstado('entrando')
        obs.disconnect()
      }
    }, { rootMargin: '0px 0px -8% 0px' })
    obs.observe(el)
    return () => obs.disconnect()
  }, [])

  return (
    <div ref={ref} className={`aparecer ${estado === 'esperando' ? 'aparecer-esperando' : ''} ${estado === 'entrando' ? 'aparecer-entrando' : ''} ${className}`}
      style={retraso ? { animationDelay: `${retraso}ms` } : undefined}>
      {children}
    </div>
  )
}

// Cifra que cuenta desde 0 hasta su valor cuando aparece en pantalla. El HTML
// del servidor ya trae el número final (no mueve el layout: cifras tabulares).
export function Contador({ valor, className = '' }: { valor: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const [mostrado, setMostrado] = useState(valor)

  useEffect(() => {
    const el = ref.current
    if (!el || reducido() || valor <= 0 || !('IntersectionObserver' in window)) return
    let frame = 0
    const obs = new IntersectionObserver(entradas => {
      if (!entradas.some(e => e.isIntersecting)) return
      obs.disconnect()
      const inicio = performance.now()
      const duracion = 900
      const paso = (t: number) => {
        const p = Math.min(1, (t - inicio) / duracion)
        setMostrado(Math.round(valor * (1 - Math.pow(1 - p, 3))))
        if (p < 1) frame = requestAnimationFrame(paso)
      }
      setMostrado(0)
      frame = requestAnimationFrame(paso)
    })
    obs.observe(el)
    return () => { obs.disconnect(); cancelAnimationFrame(frame) }
  }, [valor])

  return <span ref={ref} className={`tabular-nums ${className}`}>{mostrado.toLocaleString('es-AR')}</span>
}
