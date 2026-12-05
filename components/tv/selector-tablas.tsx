'use client'

import Link from 'next/link'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { TablaTV } from '@/components/tv/tabla-tv'
import { LlaveTV } from '@/components/tv/llave-tv'
import type { PestanaTablas } from '@/lib/types'

// Selector de tablas en dos niveles (T4):
//  1. torneo o fase (Clasificación · Copa de Oro · Copa de Plata): paralelogramos;
//  2. adentro, las zonas y/o Tabla / Llaves: subrayado naranja que se desliza.
// En el celular el primer nivel ocupa todo el ancho; si no entra, se desliza
// con snap y bordes difuminados, y la opción activa se trae a la vista.
// Teclado: flechas, Inicio y Fin (patrón de pestañas de WAI-ARIA).
// La selección queda en la URL (?ver=…) para poder compartirla.
// chica: la versión de la portada (tabla resumida, sin llaves).
export function SelectorTablas({ pestanas, chica, idBase = 'tablas' }: { pestanas: PestanaTablas[]; chica?: boolean; idBase?: string }) {
  const visibles = chica ? pestanas.filter(p => p.tabla) : pestanas
  const grupos = [...new Map(visibles.map(p => [p.grupoId, { id: p.grupoId, titulo: p.grupoTitulo, nota: p.nota }])).values()]
  const inicial = visibles.find(p => p.enJuego)?.id ?? visibles[visibles.length - 1]?.id
  const [activa, setActiva] = useState(inicial)

  // Si el link trae ?ver=…, se abre esa (después de montar: la página es estática)
  useEffect(() => {
    if (chica) return
    const ver = new URLSearchParams(window.location.search).get('ver')
    // eslint-disable-next-line react-hooks/set-state-in-effect -- se lee la URL una sola vez, al montar
    if (ver && visibles.some(p => p.id === ver)) setActiva(ver)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const actual = visibles.find(p => p.id === activa) ?? visibles[0]
  const delGrupo = visibles.filter(p => p.grupoId === actual?.grupoId)
  const grupo = grupos.find(g => g.id === actual?.grupoId)

  function elegir(id: string) {
    setActiva(id)
    if (chica) return
    const url = new URL(window.location.href)
    url.searchParams.set('ver', id)
    window.history.replaceState(null, '', url)
  }
  const elegirGrupo = (gid: string) => {
    const opciones = visibles.filter(p => p.grupoId === gid)
    elegir((opciones.find(p => p.enJuego) ?? opciones[0]).id)
  }

  // --- Primer nivel: bordes difuminados y activo a la vista ---
  const nivel1 = useRef<HTMLDivElement>(null)
  const [bordes, setBordes] = useState({ antes: false, sigue: false })
  useEffect(() => {
    const el = nivel1.current
    if (!el) return
    const medir = () => setBordes({ antes: el.scrollLeft > 4, sigue: el.scrollLeft + el.clientWidth < el.scrollWidth - 4 })
    medir()
    el.addEventListener('scroll', medir, { passive: true })
    window.addEventListener('resize', medir)
    return () => { el.removeEventListener('scroll', medir); window.removeEventListener('resize', medir) }
  }, [])
  useEffect(() => {
    nivel1.current?.querySelector<HTMLElement>('[aria-selected="true"]')?.scrollIntoView({ inline: 'nearest', block: 'nearest' })
  }, [actual?.grupoId])

  // --- Segundo nivel: el subrayado se desliza hasta la opción elegida ---
  const nivel2 = useRef<HTMLDivElement>(null)
  const [indicador, setIndicador] = useState<{ left: number; width: number } | null>(null)
  useLayoutEffect(() => {
    const b = nivel2.current?.querySelector<HTMLElement>('[aria-selected="true"]')
    setIndicador(b ? { left: b.offsetLeft, width: b.offsetWidth } : null)
  }, [activa, delGrupo.length])

  function teclado(e: React.KeyboardEvent, ids: string[], actualId: string, ir: (id: string) => void, prefijo: string) {
    const i = ids.indexOf(actualId)
    const d = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? ids.length - 1 : null
    if (d === null) return
    e.preventDefault()
    const nuevo = ids[(d + ids.length) % ids.length]
    ir(nuevo)
    requestAnimationFrame(() => document.getElementById(`${prefijo}-${nuevo}`)?.focus())
  }

  if (!actual) return <p className="tv-vacio">Todavía no hay tablas para mostrar.</p>

  const idPanel = `${idBase}-panel`
  return (
    <div>
      <div className={`tv-sel1-marco${bordes.antes ? ' antes' : ''}${bordes.sigue ? ' sigue' : ''}`}>
        <div className="tv-sel1" role="tablist" aria-label="Torneo o fase" ref={nivel1}
          onKeyDown={e => teclado(e, grupos.map(g => g.id), actual.grupoId, elegirGrupo, `${idBase}-g`)}>
          {grupos.map(g => {
            const sel = g.id === actual.grupoId
            return (
              <button key={g.id} id={`${idBase}-g-${g.id}`} type="button" role="tab" aria-selected={sel} tabIndex={sel ? 0 : -1}
                aria-controls={idPanel} onClick={() => elegirGrupo(g.id)}>
                {g.titulo}
              </button>
            )
          })}
        </div>
      </div>

      <div className="tv-sel2" ref={nivel2} role={delGrupo.length > 1 ? 'tablist' : undefined} aria-label={delGrupo.length > 1 ? `Dentro de ${grupo?.titulo}` : undefined}
        onKeyDown={e => delGrupo.length > 1 && teclado(e, delGrupo.map(p => p.id), actual.id, elegir, `${idBase}-p`)}>
        {delGrupo.length > 1 && delGrupo.map(p => {
          const sel = p.id === actual.id
          return (
            <button key={p.id} id={`${idBase}-p-${p.id}`} type="button" role="tab" aria-selected={sel} tabIndex={sel ? 0 : -1}
              aria-controls={idPanel} onClick={() => elegir(p.id)}>
              {p.subTitulo}
            </button>
          )
        })}
        {delGrupo.length > 1 && indicador && <span className="indicador" aria-hidden="true" style={indicador} />}
        {grupo?.nota && <span className="info">{grupo.nota}</span>}
      </div>

      {/* Un solo panel por vez: nada queda renderizado de la pestaña anterior */}
      <div id={idPanel} role="tabpanel" aria-labelledby={delGrupo.length > 1 ? `${idBase}-p-${actual.id}` : `${idBase}-g-${actual.grupoId}`}>
        {actual.tabla && <TablaTV tabla={actual.tabla} chica={chica} />}
        {actual.llave && <LlaveTV llave={actual.llave} />}
      </div>
      {chica && <p style={{ marginTop: 6 }}><Link className="tv-enlace" href={`/tablas?ver=${encodeURIComponent(actual.id)}`}>Ver la tabla completa</Link></p>}
    </div>
  )
}
