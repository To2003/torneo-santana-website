'use client'

import {
  createContext, useCallback, useContext, useEffect, useOptimistic, useRef, useState, useTransition,
  type ButtonHTMLAttributes, type ReactNode,
} from 'react'
import type { Resultado } from '@/lib/admin/servidor'

// Kit mínimo del panel. Clases de app/admin/admin.css (prototipo-admin.html).

// --- Botón -----------------------------------------------------------------------

type Variante = 'pri' | 'danger' | 'normal'

export function Boton({
  variante = 'normal', chico, grande, cargando, trabajando = 'Guardando…', children, className = '', ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variante?: Variante; chico?: boolean; grande?: boolean
  // Mientras está en true: deshabilitado, spinner y el verbo en gerundio
  cargando?: boolean; trabajando?: string
}) {
  const clases = ['btn', variante !== 'normal' ? variante : '', chico ? 'sm' : '', grande ? 'grande' : '', cargando ? 'trabajando' : '', className].filter(Boolean).join(' ')
  return (
    <button type="button" className={clases} {...props} disabled={props.disabled || cargando} aria-busy={cargando || undefined}>
      {cargando ? <><Spinner />{trabajando}</> : children}
    </button>
  )
}

export function Spinner() {
  return <span className="spin" aria-hidden="true" />
}

// --- Campo -----------------------------------------------------------------------

// --- Elegir archivo ----------------------------------------------------------------
// El <input type="file"> nativo muestra su texto en el idioma del navegador
// ("Choose File"); este lo tapa con un botón propio en castellano y el nombre
// del archivo elegido. `archivo` (opcional) lo controla desde afuera: con null
// se limpia (por ejemplo, después de guardar).
export function ElegirArchivo({ accept, onChange, archivo, texto = 'Elegir archivo' }: {
  accept: string; onChange: (f: File | null) => void; archivo?: File | null; texto?: string
}) {
  const ref = useRef<HTMLInputElement>(null)
  const [propio, setPropio] = useState<File | null>(null)
  const actual = archivo === undefined ? propio : archivo
  useEffect(() => { if (archivo === null && ref.current) ref.current.value = '' }, [archivo])
  return (
    <span className="archivo">
      <input ref={ref} type="file" accept={accept} onChange={e => { const f = e.target.files?.[0] ?? null; setPropio(f); onChange(f) }} />
      <span className="boton">{actual ? 'Cambiar' : texto}</span>
      <span className="nombre">{actual ? actual.name : 'Ningún archivo elegido'}</span>
    </span>
  )
}

export function Campo({ etiqueta, ayuda, children, className, style }: { etiqueta: ReactNode; ayuda?: ReactNode; children: ReactNode; className?: string; style?: React.CSSProperties }) {
  return (
    <label className={`fld ${className ?? ''}`} style={style}>
      {etiqueta}
      {children}
      {ayuda && <span className="ayuda">{ayuda}</span>}
    </label>
  )
}

// --- Tarjeta ---------------------------------------------------------------------

export function Tarjeta({ titulo, extra, children, sinCuerpo, id }: { titulo: ReactNode; extra?: ReactNode; children: ReactNode; sinCuerpo?: boolean; id?: string }) {
  return (
    <section className="card" id={id}>
      <header>
        <h2>{titulo}</h2>
        {extra && <><span className="sp" />{extra}</>}
      </header>
      {sinCuerpo ? children : <div className="body">{children}</div>}
    </section>
  )
}

// --- Pastilla, escudo, vacío, esqueleto ------------------------------------------

export function Pill({ tipo = 'off', children, title }: { tipo?: 'on' | 'off' | 'due' | 'warnp'; children: ReactNode; title?: string }) {
  return <span className={`pill ${tipo}`} title={title}>{children}</span>
}

export function iniciales(nombre: string): string {
  return nombre
    .replace(/[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9 ]/g, '')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map(p => p[0])
    .join('')
    .toUpperCase() || '?'
}

export function Escudo({ nombre, color, logo, tamano }: { nombre: string; color?: string | null; logo?: string | null; tamano?: 'sm' | 'lg' }) {
  return (
    <span className={`crest ${tamano ?? ''}`} style={{ background: color || '#45697F' }} aria-hidden={!logo}>
      {logo
        // eslint-disable-next-line @next/next/no-img-element -- escudo chico de Storage; next/image no suma nada en el panel
        ? <img src={logo} alt={`Escudo de ${nombre}`} loading="lazy" />
        : iniciales(nombre)}
    </span>
  )
}

export function Vacio({ children }: { children: ReactNode }) {
  return <div className="empty">{children}</div>
}

export function Esqueleto({ lineas = 4 }: { lineas?: number }) {
  return (
    <div className="pila" aria-busy="true" aria-label="Cargando">
      {Array.from({ length: lineas }, (_, i) => <div key={i} className="skel" style={{ width: `${90 - (i % 3) * 18}%` }} />)}
    </div>
  )
}

// --- Interruptor -----------------------------------------------------------------

export function Interruptor({ activo, onCambio, etiqueta, deshabilitado, ocupado }: { activo: boolean; onCambio: (nuevo: boolean) => void; etiqueta: string; deshabilitado?: boolean; ocupado?: boolean }) {
  return (
    <button
      type="button" className={`sw${ocupado ? ' ocupado' : ''}`} role="switch" aria-checked={activo} aria-label={etiqueta}
      aria-busy={ocupado || undefined} disabled={deshabilitado || ocupado} onClick={() => onCambio(!activo)}
    />
  )
}

// Interruptor que guarda solo: se mueve en el acto (optimista); si la base
// falla, vuelve a su lugar y avisa con el error.
export function InterruptorAccion({
  activo, etiqueta, accion, mensaje, soloLectura, deshabilitado,
}: {
  activo: boolean; etiqueta: string
  accion: (nuevo: boolean) => Promise<Resultado<unknown>>
  // Aviso al terminar según cómo quedó ("Sección visible" / "Sección oculta")
  mensaje: (nuevo: boolean) => string
  soloLectura?: boolean; deshabilitado?: boolean
}) {
  const { toast } = useAvisos()
  const [visto, setVisto] = useOptimistic(activo)
  const [pendiente, startTransition] = useTransition()
  return (
    <Interruptor
      activo={visto} etiqueta={etiqueta} deshabilitado={deshabilitado} ocupado={pendiente}
      onCambio={nuevo => startTransition(async () => {
        setVisto(nuevo)
        const r = soloLectura ? await simular() : await accion(nuevo)
        if (!r.ok) toast(r.error, 'mal')
        else toast(soloLectura && !enVideo() ? `Vista previa: ${mensaje(nuevo).toLowerCase()} (no se guardó)` : mensaje(nuevo))
      })}
    />
  )
}

// --- Acciones con respuesta inmediata ---------------------------------------------

// En la vista previa (sin sesión) las acciones se simulan con una demora, para
// que se vea el estado "trabajando" igual que con la base.
export const DEMORA_VISTA_PREVIA = 900
// Grabación del video tutorial (scripts/video/ marca <html data-video="1">):
// en la vista previa, los avisos salen como en el panel de verdad
export const enVideo = () => typeof document !== 'undefined' && document.documentElement.dataset.video === '1'
export async function simular(): Promise<Resultado<null>> {
  await new Promise(r => setTimeout(r, DEMORA_VISTA_PREVIA))
  return { ok: true, data: null }
}

// Corre una acción del panel dentro de una transición. El estado "trabajando"
// dura hasta que los datos nuevos están en pantalla: la acción del servidor
// invalida la página (revalidatePath / refresh) y React mantiene la
// transición pendiente hasta pintar el resultado. Cada botón tiene su clave,
// así solo la fila tocada muestra que está trabajando.
export function useAccion(soloLectura?: boolean) {
  const { toast } = useAvisos()
  const [pendiente, startTransition] = useTransition()
  const [clave, setClave] = useState<string | null>(null)

  const correr = useCallback(<T,>(
    claveAccion: string,
    accion: () => Promise<Resultado<T>>,
    opciones: {
      ok?: string
      // Cambio optimista (useOptimistic): se ve en el acto y vuelve solo si falla
      optimista?: () => void
      alTerminar?: (data: T) => void
      alFallar?: (error: string) => void
    } = {}
  ) => {
    setClave(claveAccion)
    startTransition(async () => {
      opciones.optimista?.()
      let r: Resultado<T>
      try {
        r = soloLectura ? (await simular()) as Resultado<T> : await accion()
      } catch {
        // Se cortó la conexión o el servidor no respondió: que el botón vuelva
        r = { ok: false, error: 'No se pudo conectar con el servidor. Revisá la conexión y probá de nuevo.' }
      }
      if (!r.ok) {
        toast(r.error, 'mal')
        opciones.alFallar?.(r.error)
        return
      }
      if (opciones.ok) toast(soloLectura && !enVideo() ? `Vista previa: ${opciones.ok.toLowerCase()} (no se guardó nada)` : opciones.ok)
      opciones.alTerminar?.(r.data)
    })
  }, [soloLectura, toast])

  return {
    correr,
    pendiente,
    // ¿Está trabajando esta acción en particular?
    ocupado: (c: string) => pendiente && clave === c,
  }
}

// --- Modal -----------------------------------------------------------------------

export function Modal({
  abierto, titulo, onCerrar, children, pie, ancho,
}: { abierto: boolean; titulo: ReactNode; onCerrar: () => void; children: ReactNode; pie?: ReactNode; ancho?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (abierto && !d.open) d.showModal()
    if (!abierto && d.open) d.close()
  }, [abierto])

  return (
    <dialog
      ref={ref}
      className={ancho ? 'ancho' : undefined}
      // Escape: el navegador dispara "cancel"; lo cerramos desde el estado de React
      onCancel={e => { e.preventDefault(); onCerrar() }}
      onClick={e => { if (e.target === ref.current) onCerrar() }}
    >
      {abierto && (
        <>
          <header>
            <h2>{titulo}</h2>
            <button type="button" aria-label="Cerrar" onClick={onCerrar}>×</button>
          </header>
          <div className="dbody">{children}</div>
          {pie && <footer>{pie}</footer>}
        </>
      )}
    </dialog>
  )
}

// --- Toasts y confirmaciones (dentro de la página, nunca confirm()) -------------

interface PedidoConfirmacion {
  titulo: string
  mensaje: ReactNode
  aviso?: ReactNode
  confirmar?: string
  peligro?: boolean
  resolver: (ok: boolean) => void
}

interface ContextoAvisos {
  toast: (mensaje: string, tipo?: 'ok' | 'mal') => void
  confirmar: (opciones: Omit<PedidoConfirmacion, 'resolver'>) => Promise<boolean>
}

const Avisos = createContext<ContextoAvisos | null>(null)

export function ProveedorAvisos({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{ mensaje: string; tipo: 'ok' | 'mal'; id: number } | null>(null)
  const [pedido, setPedido] = useState<PedidoConfirmacion | null>(null)

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), toast.tipo === 'mal' ? 5000 : 2800)
    return () => clearTimeout(t)
  }, [toast])

  const mostrarToast = useCallback((mensaje: string, tipo: 'ok' | 'mal' = 'ok') => setToast({ mensaje, tipo, id: Date.now() }), [])
  const confirmar = useCallback(
    (opciones: Omit<PedidoConfirmacion, 'resolver'>) => new Promise<boolean>(resolver => setPedido({ ...opciones, resolver })),
    []
  )
  const cerrar = (ok: boolean) => { pedido?.resolver(ok); setPedido(null) }

  return (
    <Avisos.Provider value={{ toast: mostrarToast, confirmar }}>
      {children}
      {toast && <div key={toast.id} className={`toast ${toast.tipo === 'mal' ? 'mal' : ''}`} role="status" aria-live="polite">{toast.mensaje}</div>}
      <Modal
        abierto={!!pedido}
        titulo={pedido?.titulo ?? ''}
        onCerrar={() => cerrar(false)}
        pie={<>
          <Boton onClick={() => cerrar(false)}>Cancelar</Boton>
          <Boton variante={pedido?.peligro ? 'danger' : 'pri'} onClick={() => cerrar(true)}>{pedido?.confirmar ?? 'Confirmar'}</Boton>
        </>}
      >
        <div style={{ margin: 0 }}>{pedido?.mensaje}</div>
        {pedido?.aviso && <div className="warnbox">{pedido.aviso}</div>}
      </Modal>
    </Avisos.Provider>
  )
}

export function useAvisos(): ContextoAvisos {
  const ctx = useContext(Avisos)
  if (!ctx) throw new Error('useAvisos tiene que usarse dentro de ProveedorAvisos')
  return ctx
}

// --- Formato -----------------------------------------------------------------------

export const pesos = (n: number | null | undefined) => {
  const v = Math.round(Number(n ?? 0))
  return (v < 0 ? '−$' : '$') + Math.abs(v).toLocaleString('es-AR')
}
