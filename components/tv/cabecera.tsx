'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import { Menu, X } from 'lucide-react'
import { CarritoBoton } from '@/components/tienda/carrito-boton'

const ITEMS = [
  { href: '/', label: 'Inicio' },
  { href: '/tablas', label: 'Tablas' },
  { href: '/fixture', label: 'Fixture' },
  { href: '/equipos', label: 'Equipos' },
  { href: '/tienda', label: 'Tienda' },
]

// Encabezado: marca y navegación. El ítem activo es un paralelogramo naranja.
export function Cabecera() {
  const pathname = usePathname()
  const [abierto, setAbierto] = useState(false)
  const activo = (href: string) => (pathname === href || (href !== '/' && pathname.startsWith(href)) ? 'page' : undefined)

  return (
    <header className="tv-head">
      <div className="tv-wrap">
        <Link href="/" className="tv-marca tv-cond" aria-label="Torneo Santana, inicio">
          {/* eslint-disable-next-line @next/next/no-img-element -- logo chico local, siempre visible */}
          <img src="/logo-torneo.png" alt="" width={40} height={40} />
          <span>Torneo <b>Santana</b></span>
        </Link>
        <nav className="tv-nav" aria-label="Secciones">
          {ITEMS.map(i => <Link key={i.href} href={i.href} aria-current={activo(i.href)}>{i.label}</Link>)}
        </nav>
        <div className="acciones">
          <CarritoBoton />
          <button type="button" className="tv-menu-btn" aria-expanded={abierto} aria-controls="menu-movil"
            aria-label={abierto ? 'Cerrar menú' : 'Abrir menú'} onClick={() => setAbierto(a => !a)}>
            {abierto ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>
      {abierto && (
        <nav id="menu-movil" className="tv-nav-movil" aria-label="Secciones">
          {ITEMS.map(i => <Link key={i.href} href={i.href} aria-current={activo(i.href)} onClick={() => setAbierto(false)}>{i.label}</Link>)}
        </nav>
      )}
    </header>
  )
}
