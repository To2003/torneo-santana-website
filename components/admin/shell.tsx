'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ICONOS, paginasPara } from '@/lib/admin/paginas'
import type { Rol } from '@/lib/admin/servidor'
import { cerrarSesion } from '@/app/admin/acciones-sesion'

// Barra lateral en escritorio y barra inferior en el celular (prototipo-admin.html)
export function Shell({ rol, nombre, children }: { rol: Rol; nombre: string; children: ReactNode }) {
  const pathname = usePathname()
  const paginas = paginasPara(rol)
  const actual = (ruta: string) => (pathname === ruta || pathname.startsWith(ruta + '/') ? 'page' : undefined)

  // En el celular la barra de abajo se desliza: la sección actual queda a la vista
  const barra = useRef<HTMLElement>(null)
  useEffect(() => {
    barra.current?.querySelector('[aria-current="page"]')?.scrollIntoView({ inline: 'center', block: 'nearest' })
  }, [pathname])

  const enlace = (p: (typeof paginas)[number]) => (
    <Link key={p.ruta} href={p.ruta} aria-current={actual(p.ruta)}>
      {/* ICONOS son trazos SVG fijos del código (lib/admin/paginas.ts), nunca datos de usuarios */}
      <svg viewBox="0 0 20 20" aria-hidden="true" dangerouslySetInnerHTML={{ __html: ICONOS[p.icono] }} />
      {p.titulo}
    </Link>
  )

  return (
    <>
      <BarraCarga />
      <div className="shell">
        <aside className="side" aria-label="Menú del panel">
          <Link href="/admin" className="brand"><b>TORNEO</b><i>SANTANA</i></Link>
          <div className="navgrp">CADA FECHA</div>
          <nav className="nav">{paginas.filter(p => p.grupo === 1).map(enlace)}</nav>
          {paginas.some(p => p.grupo === 2) && <>
            <div className="navgrp">DE VEZ EN CUANDO</div>
            <nav className="nav">{paginas.filter(p => p.grupo === 2).map(enlace)}</nav>
          </>}
          <div className="sidefoot">
            {nombre}{rol === 'resultados' ? ' · solo resultados' : ''}<br />
            <a href="/" target="_blank" rel="noopener">Ver el sitio</a>
            <form action={cerrarSesion}><button type="submit">Salir</button></form>
          </div>
        </aside>
        <div className="main">{children}</div>
      </div>
      <nav className="mobnav" aria-label="Menú del panel" ref={barra}>
        {paginas.map(p => <Link key={p.ruta} href={p.ruta} aria-current={actual(p.ruta)}>{p.titulo}</Link>)}
        <form action={cerrarSesion} style={{ display: 'contents' }}>
          <button type="submit" style={{ background: 'none', border: 0, color: '#C3D4E2', fontSize: 12.5, padding: '10px 12px', minHeight: 44 }}>Salir</button>
        </form>
      </nav>
    </>
  )
}

// Barra de arriba de cada pantalla: título y, a la derecha, lo que haga falta
export function Encabezado({ titulo, children }: { titulo: string; children?: ReactNode }) {
  return (
    <header className="topbar">
      <h1>{titulo}</h1>
      <span className="sp" />
      {children}
    </header>
  )
}

// Barra fina arriba desde que se toca un enlace del panel hasta que la pantalla
// nueva está en el navegador (el esqueleto de loading.tsx aparece en el acto).
function BarraCarga() {
  const pathname = usePathname()
  const [cargando, setCargando] = useState(false)
  const [ruta, setRuta] = useState(pathname)
  // Cambió la ruta: terminó de cargar (ajuste de estado durante el render, sin efecto)
  if (ruta !== pathname) { setRuta(pathname); setCargando(false) }

  useEffect(() => {
    function alTocar(e: MouseEvent) {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const a = (e.target as HTMLElement | null)?.closest('a')
      if (!a || a.target === '_blank' || a.hasAttribute('download')) return
      const url = new URL(a.href, location.href)
      if (url.origin !== location.origin || !url.pathname.startsWith('/admin')) return
      if (url.pathname === location.pathname && url.search === location.search) return
      setCargando(true)
    }
    // En captura: next/link cancela el clic (preventDefault) para navegar él mismo
    document.addEventListener('click', alTocar, true)
    return () => document.removeEventListener('click', alTocar, true)
  }, [])

  return cargando ? <div className="barra-carga" role="progressbar" aria-label="Cargando la pantalla" /> : null
}
