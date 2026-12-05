'use client'

import Image from 'next/image'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { ConfigPopupSponsors, Sponsor } from '@/lib/types'
import '@/styles/transmision.css'

// Espacios de sponsors del sitio público (T3: tarjeta, no logo suelto).
// Cada aparición es una tarjeta: logo + nombre + texto corto + botón
// (sponsors.boton o "Visitar"), con el rótulo "Presentado por" o "Sponsor".
// Reglas (SPEC-NOCHE F6, siguen valiendo):
// - sin sponsors activos, ningún espacio deja hueco ni título vacío;
// - links con rel="sponsored noopener noreferrer" y target="_blank";
// - el clic se registra con sponsor_click sin demorar ni romper la navegación;
// - logos con next/image, object-fit: contain, sobre fondo neutro, tamaño fijo.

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

function iniciales(nombre: string) {
  return nombre.replace(/[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9 ]/g, '').split(' ').filter(Boolean).slice(0, 2).map(p => p[0]).join('').toUpperCase() || '?'
}

// Logo sin recortar ni deformar; sin logo, las iniciales
function Logo({ sponsor, lado }: { sponsor: Sponsor; lado: number }) {
  return (
    <span className="logo">
      {sponsor.logo
        ? <Image src={sponsor.logo} alt="" width={lado} height={lado} sizes={`${lado}px`} />
        : <span className="ini" aria-hidden="true">{iniciales(sponsor.nombre)}</span>}
    </span>
  )
}

const textoBoton = (s: Sponsor) => s.boton?.trim() || 'Visitar'

// La tarjeta de transmisión: rótulo amarillo + cuerpo blanco
export function TarjetaSponsor({ sponsor, lugar, rotulo, clase }: { sponsor: Sponsor; lugar: Lugar; rotulo: ReactNode; clase: string }) {
  return (
    <div className={`tv-sponsor ${clase}`}>
      <div className="lab">{rotulo}</div>
      <EnlaceSponsor sponsor={sponsor} lugar={lugar} className="cuerpo">
        <Logo sponsor={sponsor} lado={80} />
        <span className="txt">
          <h3>{sponsor.nombre}</h3>
          {sponsor.texto && <p>{sponsor.texto}</p>}
        </span>
        {sponsor.link && <span className="ir">{textoBoton(sponsor)}</span>}
      </EnlaceSponsor>
    </div>
  )
}

// VIP: "Presentado por", bajo el hero (ancho de contenido, hasta 720 px)
export function FranjaPresentadoPor({ sponsors }: { sponsors: Sponsor[] }) {
  if (sponsors.length === 0) return null
  return (
    <section aria-label="Presentado por" className="tv-wrap" style={{ position: 'relative', zIndex: 2 }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {sponsors.map((s, i) => (
          <TarjetaSponsor key={s.id} sponsor={s} lugar="franja" clase={i === 0 ? 'vip' : ''} rotulo={<>Presentado<br />por</>} />
        ))}
      </div>
    </section>
  )
}

// Banner entre secciones de la portada: igual de completa, más ancha. Con más
// de dos, uno por vez rotando (sin rotar si se pidió menos movimiento).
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
    <section aria-label="Sponsors" className="tv-wrap tv-sec">
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }} aria-live={rota ? 'polite' : undefined}>
        {visibles.map(s => <TarjetaSponsor key={s.id} sponsor={s} lugar="banner" clase="banner" rotulo="Sponsor" />)}
      </div>
    </section>
  )
}

// Tira al pie: versión compacta (logo + nombre), con scroll horizontal
export function TiraSponsors({ sponsors }: { sponsors: Sponsor[] }) {
  if (sponsors.length === 0) return null
  return (
    <section aria-label="Sponsors" className="tv-tira">
      <div className="tv-wrap">
        <div className="tv-h3">Sponsors</div>
        <div className="fila">
          {sponsors.map(s => (
            <EnlaceSponsor key={s.id} sponsor={s} lugar="tira" className="item">
              <span className="logo">{s.logo ? <Image src={s.logo} alt="" width={38} height={38} sizes="38px" /> : <span aria-hidden="true" style={{ font: '900 italic 16px var(--tv-titulos)', color: 'var(--tv-navy)' }}>{iniciales(s.nombre)}</span>}</span>
              <b>{s.nombre}</b>
            </EnlaceSponsor>
          ))}
        </div>
      </div>
    </section>
  )
}

// Pop-up VIP: se enciende con config.sponsors_popup.activo y sale una vez cada
// frecuencia_horas por visitante (localStorage). Es la misma tarjeta en compu y
// en celular: hasta 360 px, abajo a la derecha con 24 px de margen, cerrar de
// 32 px adentro. No tapa nada importante ni bloquea (no es modal).
const CLAVE_POPUP = 'torneo-santana-popup-sponsor'

export function TarjetaPopup({ sponsor, onCerrar, cerrarRef, estatica }: {
  sponsor: Sponsor; onCerrar?: () => void; cerrarRef?: React.Ref<HTMLButtonElement>; estatica?: boolean
}) {
  return (
    <div role={estatica ? undefined : 'dialog'} aria-modal={estatica ? undefined : false} aria-label={`Sponsor: ${sponsor.nombre}`}
      className="tv-popup" style={estatica ? { position: 'relative', right: 'auto', bottom: 'auto' } : undefined}>
      <span className="lab">Sponsor</span>
      <button ref={cerrarRef} type="button" className="cerrar" onClick={onCerrar} aria-label="Cerrar">×</button>
      <EnlaceSponsor sponsor={sponsor} lugar="popup" className="cuerpo">
        <Logo sponsor={sponsor} lado={64} />
        <span style={{ minWidth: 0 }}>
          <h3>{sponsor.nombre}</h3>
          {sponsor.texto && <p>{sponsor.texto}</p>}
          {sponsor.link && <span className="ir">{textoBoton(sponsor)}</span>}
        </span>
      </EnlaceSponsor>
    </div>
  )
}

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
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') cerrar() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [abierto])

  function cerrar() {
    setAbierto(false)
    try { localStorage.setItem(CLAVE_POPUP, String(Date.now())) } catch { /* nada */ }
  }

  if (!abierto || !sponsor) return null
  return <TarjetaPopup sponsor={sponsor} onCerrar={cerrar} cerrarRef={cerrarRef} />
}
