'use client'

import { useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/utils'
import { TablaSimple } from '@/components/shared/tabla-simple'
import { LlaveView } from '@/components/llaves/llave-view'
import type { PestanaTablas } from '@/lib/types'

interface TablasTabsProps {
  // Una pestaña por tabla (zona o torneo) y por llave, en el orden en que se muestran
  pestanas: PestanaTablas[]
}

export function TablasTabs({ pestanas }: TablasTabsProps) {
  // Arranca en lo que se está jugando ahora
  const inicial = pestanas.find(p => p.enJuego)?.id ?? pestanas[0]?.id
  const [activa, setActiva] = useState(inicial)
  const pestanaActiva = pestanas.find(p => p.id === activa)

  // En el celular la pestaña en juego puede quedar fuera de la barra (hoy es la
  // 5 de 6): al montar se la trae al centro. block: 'nearest' evita mover la página.
  const pestanaInicialRef = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    pestanaInicialRef.current?.scrollIntoView({ inline: 'center', block: 'nearest' })
  }, [])

  // Teclado (patrón de pestañas de WAI-ARIA): flechas, Inicio y Fin
  function moverConFlechas(e: React.KeyboardEvent<HTMLDivElement>) {
    const i = pestanas.findIndex(p => p.id === activa)
    const destino = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? pestanas.length - 1 : null
    if (destino === null) return
    e.preventDefault()
    const nueva = pestanas[(destino + pestanas.length) % pestanas.length]
    setActiva(nueva.id)
    const boton = document.getElementById(`pestana-${nueva.id}`)
    boton?.focus()
    boton?.scrollIntoView({ inline: 'nearest', block: 'nearest' })
  }

  if (pestanas.length === 0) {
    return <p className="text-center italic text-white/70">Todavía no hay tablas para mostrar.</p>
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-center">
        <div role="tablist" aria-label="Tablas" onKeyDown={moverConFlechas} className="inline-flex max-w-full overflow-x-auto rounded-full bg-torneo-primary-dark p-1 shadow-lg">
          {pestanas.map((pestana) => {
            const seleccionada = activa === pestana.id
            return (
              <button
                key={pestana.id}
                ref={pestana.id === inicial ? pestanaInicialRef : undefined}
                type="button"
                role="tab"
                id={`pestana-${pestana.id}`}
                aria-selected={seleccionada}
                aria-controls="panel-tablas"
                tabIndex={seleccionada ? 0 : -1}
                onClick={() => setActiva(pestana.id)}
                className={cn(
                  'whitespace-nowrap rounded-full px-3 py-2 text-[13px] font-semibold sm:px-5 sm:text-sm transition-colors outline-none focus-visible:ring-2 focus-visible:ring-torneo-accent',
                  seleccionada ? 'bg-torneo-accent text-torneo-primary-dark' : 'text-white/75 hover:text-white'
                )}
              >
                {pestana.titulo}
                {pestana.enJuego && (
                  <><span className={cn('ml-1.5 inline-block h-1.5 w-1.5 rounded-full align-middle', seleccionada ? 'bg-torneo-primary-dark' : 'bg-torneo-accent')} aria-hidden="true" /><span className="sr-only"> (en juego)</span></>
                )}
              </button>
            )
          })}
        </div>
      </div>

      {/* key: el panel entra suave al cambiar de pestaña (sin movimiento si se pidió reducirlo) */}
      <div role="tabpanel" id="panel-tablas" aria-labelledby={`pestana-${activa}`} tabIndex={0} key={activa} className="panel-entrar outline-none">
        {pestanaActiva?.tabla && (
          <TablaSimple
            titulo={pestanaActiva.tabla.titulo}
            posiciones={pestanaActiva.tabla.posiciones}
            corte={pestanaActiva.tabla.corte}
            variante={pestanaActiva.tabla.variante}
          />
        )}
        {pestanaActiva?.llave && <LlaveView llave={pestanaActiva.llave} />}
      </div>
    </div>
  )
}
