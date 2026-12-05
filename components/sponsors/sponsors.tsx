'use client'

import Image from 'next/image'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { ConfigPopupSponsors, Sponsor } from '@/lib/types'

// Espacios de sponsors del sitio público. Reglas (SPEC-NOCHE F6):
// - sin sponsors activos, ningún espacio deja hueco ni título vacío;
// - cada espacio se rotula "Sponsor" o "Publicidad";
// - links con rel="sponsored noopener noreferrer" y target="_blank";
// - el clic se registra con sponsor_click sin demorar ni romper la navegación;
// - logos con next/image, ancho y alto fijos (no mueven el layout).

type Lugar = 'franja' | 'popup' | 'banner' | 'tira'

// Fire-and-forget: keepalive deja que el pedido termine aunque se abra otra
// pestaña. Si falla, no pasa nada.
function registrarClic(id: number, lugar: Lugar) {
  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    if (!url || !key) return
    void fetch(`${url}/rest/v1/rpc/sponsor_click`, {
      method: 'POST',
      keepalive: true,
      headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_id: id, p_lugar: lugar }),
    }).catch(() => {})
  } catch {
    // nada: un clic sin contar nunca puede romper la navegación
  }
}

function EnlaceSponsor({ sponsor, lugar, className, children }: { sponsor: Sponsor; lugar: Lugar; className?: string; children: ReactNode }) {
  if (!sponsor.link) return <div className={className}>{children}</div>
  return (
    <a href={sponsor.link} target="_blank" rel="sponsored noopener noreferrer" className={className}
      onClick={() => registrarClic(sponsor.id, lugar)} aria-label={`${sponsor.nombre} (abre en otra pestaña)`}>
      {children}
    </a>
  )
}

function Logo({ sponsor, ancho, alto, className }: { sponsor: Sponsor; ancho: number; alto: number; className?: string }) {
  if (!sponsor.logo) {
    return <span className={`flex items-center justify-center text-center font-bold ${className ?? ''}`} style={{ width: ancho, height: alto }}>{sponsor.nombre}</span>
  }
  return (
    <Image src={sponsor.logo} alt={sponsor.nombre} width={ancho} height={alto} sizes={`${ancho}px`}
      className={`object-contain ${className ?? ''}`} style={{ width: ancho, height: alto }} />
  )
}

const Rotulo = ({ children, claro }: { children: ReactNode; claro?: boolean }) => (
  <span className={`text-[10px] font-bold uppercase tracking-[0.18em] ${claro ? 'text-white/55' : 'text-slate-500'}`}>{children}</span>
)

// VIP: franja "Presentado por" debajo del hero
export function FranjaPresentadoPor({ sponsors }: { sponsors: Sponsor[] }) {
  if (sponsors.length === 0) return null
  return (
    <section aria-label="Sponsors principales" className="border-y border-white/10 bg-torneo-primary-dark">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-8 gap-y-3 px-4 py-4">
        <span className="flex flex-col items-center leading-tight">
          <span className="text-sm font-semibold text-white/80">Presentado por</span>
          <Rotulo claro>Sponsor</Rotulo>
        </span>
        {sponsors.map(s => (
          <EnlaceSponsor key={s.id} sponsor={s} lugar="franja"
            className="rounded-lg bg-white px-3 py-2 shadow-sm outline-none transition-transform hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-torneo-accent motion-reduce:transition-none motion-reduce:hover:translate-y-0">
            <Logo sponsor={s} ancho={132} alto={44} className="text-sm text-torneo-primary-dark" />
          </EnlaceSponsor>
        ))}
      </div>
    </section>
  )
}

// Banner entre secciones de la portada: con uno o dos, apilados; con más, uno
// por vez rotando (sin rotar si el usuario pidió menos movimiento)
export function BannerSponsors({ sponsors }: { sponsors: Sponsor[] }) {
  const [i, setI] = useState(0)
  const rota = sponsors.length > 2

  useEffect(() => {
    if (!rota || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const t = setInterval(() => setI(x => (x + 1) % sponsors.length), 7000)
    return () => clearInterval(t)
  }, [rota, sponsors.length])

  if (sponsors.length === 0) return null
  const visibles = rota ? [sponsors[i % sponsors.length]] : sponsors

  return (
    <section aria-label="Publicidad" className="bg-court py-6">
      <div className="relative mx-auto max-w-5xl space-y-3 px-4">
        {visibles.map(s => (
          <EnlaceSponsor key={s.id} sponsor={s} lugar="banner"
            className="flex min-h-[96px] items-center gap-4 rounded-xl bg-white p-4 shadow-lg ring-1 ring-black/5 outline-none transition-shadow hover:shadow-xl focus-visible:ring-2 focus-visible:ring-torneo-accent">
            <Logo sponsor={s} ancho={120} alto={64} className="shrink-0 text-torneo-primary-dark" />
            <span className="min-w-0 flex-1">
              <Rotulo>Publicidad</Rotulo>
              <span className="block text-lg font-bold text-torneo-primary-dark">{s.nombre}</span>
              {s.texto && <span className="block text-sm text-slate-600">{s.texto}</span>}
            </span>
          </EnlaceSponsor>
        ))}
        {rota && (
          <div className="flex justify-center gap-1.5" aria-hidden="true">
            {sponsors.map((s, j) => <span key={s.id} className={`h-1.5 w-1.5 rounded-full ${j === i % sponsors.length ? 'bg-torneo-accent' : 'bg-white/50'}`} />)}
          </div>
        )}
      </div>
    </section>
  )
}

// Tira de logos al pie, con scroll horizontal nativo (sin librerías)
export function TiraSponsors({ sponsors }: { sponsors: Sponsor[] }) {
  if (sponsors.length === 0) return null
  return (
    <section aria-label="Sponsors" className="border-t border-white/10 bg-torneo-primary-dark">
      <div className="mx-auto max-w-7xl px-4 py-4">
        <div className="mb-2 text-center"><Rotulo claro>Sponsors</Rotulo></div>
        <div className="flex snap-x gap-3 overflow-x-auto pb-1 [scrollbar-width:thin] md:justify-center">
          {sponsors.map(s => (
            <EnlaceSponsor key={s.id} sponsor={s} lugar="tira"
              className="shrink-0 snap-start rounded-lg bg-white/95 px-3 py-2 outline-none focus-visible:ring-2 focus-visible:ring-torneo-accent">
              <Logo sponsor={s} ancho={96} alto={36} className="text-xs text-torneo-primary-dark" />
            </EnlaceSponsor>
          ))}
        </div>
      </div>
    </section>
  )
}

// Pop-up VIP: se enciende con config.sponsors_popup.activo y sale una vez cada
// frecuencia_horas por visitante (localStorage). Se cierra con el botón o con
// Escape, nunca bloquea el scroll y solo existe en el sitio público (no está en
// el layout de /admin ni de /equipo).
const CLAVE_POPUP = 'torneo-santana-popup-sponsor'

export function PopupSponsor({ sponsors, config }: { sponsors: Sponsor[]; config: ConfigPopupSponsors }) {
  const [abierto, setAbierto] = useState(false)
  const cerrarRef = useRef<HTMLButtonElement>(null)
  const sponsor = sponsors[0]

  useEffect(() => {
    if (!config.activo || !sponsor) return
    let ultimo = 0
    try { ultimo = Number(localStorage.getItem(CLAVE_POPUP)) || 0 } catch { /* sin localStorage: se muestra */ }
    if (Date.now() - ultimo < config.frecuencia_horas * 3600 * 1000) return
    // Un momento después de cargar, para no tapar la primera impresión
    const t = setTimeout(() => setAbierto(true), 2500)
    return () => clearTimeout(t)
  }, [config.activo, config.frecuencia_horas, sponsor])

  useEffect(() => {
    if (!abierto) return
    cerrarRef.current?.focus()
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') cerrar() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [abierto])

  function cerrar() {
    setAbierto(false)
    try { localStorage.setItem(CLAVE_POPUP, String(Date.now())) } catch { /* nada */ }
  }

  if (!abierto || !sponsor) return null
  return (
    // Sin fondo que tape ni bloqueo de scroll: una tarjeta flotante abajo
    <div role="dialog" aria-modal="false" aria-label={`Sponsor: ${sponsor.nombre}`}
      className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-sm rounded-2xl bg-white p-4 shadow-2xl ring-1 ring-black/10 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4 sm:inset-x-auto sm:right-4">
      <div className="mb-2 flex items-center justify-between">
        <Rotulo>Sponsor</Rotulo>
        <button ref={cerrarRef} type="button" onClick={cerrar} aria-label="Cerrar"
          className="-mr-1 flex h-11 w-11 items-center justify-center rounded-full text-2xl leading-none text-slate-500 hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-torneo-accent">×</button>
      </div>
      <EnlaceSponsor sponsor={sponsor} lugar="popup" className="flex items-center gap-3 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-torneo-accent">
        <Logo sponsor={sponsor} ancho={96} alto={64} className="shrink-0 text-torneo-primary-dark" />
        <span className="min-w-0">
          <span className="block font-bold text-torneo-primary-dark">{sponsor.nombre}</span>
          {sponsor.texto && <span className="block text-sm text-slate-600">{sponsor.texto}</span>}
        </span>
      </EnlaceSponsor>
    </div>
  )
}
