'use client'

import { useMemo, useState } from 'react'
import type { EquipoAdmin, PantallaPlayoffs, TorneoAdmin } from '@/lib/admin/datos'
import {
  CONFIG_POR_DEFECTO, normalizarConfigPlayoff, primeraRonda, siguienteRonda, nombreRonda,
  type ConfigPlayoff, type PartidoRonda,
} from '@/lib/fixture/playoff'
import { horariosPorDefecto } from '@/lib/fixture/generar'
import { fechaCortaConDia, fechasDeFilas } from '@/lib/horarios/esquema'
import { Encabezado } from '@/components/admin/shell'
import { Boton, Campo, Escudo, Interruptor, InterruptorAccion, Pill, Tarjeta, Vacio, useAccion, useAvisos } from '@/components/admin/ui'
import { guardarConfig } from '@/app/admin/(panel)/ajustes/acciones'
import { guardarPlayoff } from '@/app/admin/(panel)/playoffs/acciones'
import { fechasSugeridas, guardarFixture } from '@/app/admin/(panel)/torneos/acciones'

// Pantalla de Playoffs (T6): el interruptor general del sitio y, por cada
// torneo con playoff, su configuración, la vista previa de la llave con las
// posiciones actuales y los botones para armar cada ronda.

export function PlayoffsPantalla(props: PantallaPlayoffs & { soloLectura?: boolean }) {
  const { torneos, seccionPlayoffs, soloLectura } = props
  const conPlayoff = torneos.filter(t => normalizarConfigPlayoff(t.playoff) !== null)
  const sinPlayoff = torneos.filter(t => normalizarConfigPlayoff(t.playoff) === null)
  const { correr, ocupado } = useAccion(soloLectura)
  const [agregar, setAgregar] = useState<number | ''>(sinPlayoff[0]?.id ?? '')

  return (
    <>
      <Encabezado titulo="Playoffs" />
      <div className="wrap">
        <Tarjeta titulo="Llaves en el sitio">
          <div className="tog">
            <InterruptorAccion activo={seccionPlayoffs} etiqueta="Mostrar las llaves en el sitio" soloLectura={soloLectura}
              accion={v => guardarConfig('seccion_playoffs', v)} mensaje={v => (v ? 'Llaves visibles en el sitio' : 'Llaves ocultas en el sitio')} />
            <span><b>Mostrar las llaves en el sitio</b> <span className="muted" style={{ fontSize: 12.5 }}>· en /tablas, para los torneos con playoff activo</span></span>
          </div>
          {!seccionPlayoffs && <div className="infobox">Apagado: el sitio no muestra ninguna llave, aunque los torneos tengan playoff.</div>}
        </Tarjeta>

        {conPlayoff.map(t => <TarjetaPlayoff key={t.id} {...props} torneo={t} />)}

        <Tarjeta titulo="Agregar playoff">
          {sinPlayoff.length === 0 ? <Vacio>Todos los torneos ya tienen playoff.</Vacio> : (
            <div className="row" style={{ alignItems: 'flex-end' }}>
              <Campo etiqueta="Torneo" style={{ flex: '2 1 220px' }}>
                <select value={agregar} onChange={e => setAgregar(e.target.value ? Number(e.target.value) : '')}>
                  {sinPlayoff.map(t => <option key={t.id} value={t.id}>{t.nombre}</option>)}
                </select>
              </Campo>
              <Boton variante="pri" className="fijo" disabled={agregar === ''} cargando={ocupado('agregar')} trabajando="Agregando…"
                onClick={() => agregar !== '' && correr('agregar', () => guardarPlayoff(agregar, CONFIG_POR_DEFECTO), { ok: 'Playoff agregado' })}>
                Agregar playoff
              </Boton>
            </div>
          )}
        </Tarjeta>
      </div>
    </>
  )
}

function TarjetaPlayoff({ torneo, torneos, equipos, posiciones, fechas, partidos, soloLectura }: PantallaPlayoffs & { torneo: TorneoAdmin; soloLectura?: boolean }) {
  const guardada = normalizarConfigPlayoff(torneo.playoff)!
  const [cfg, setCfg] = useState<ConfigPlayoff>(guardada)
  const { correr, ocupado, pendiente } = useAccion(soloLectura)
  const { confirmar } = useAvisos()
  const set = <K extends keyof ConfigPlayoff>(k: K, v: ConfigPlayoff[K]) => setCfg(c => ({ ...c, [k]: v }))
  const cambio = JSON.stringify(cfg) !== JSON.stringify(guardada)

  const equipo = (id: number | null) => (id === null ? undefined : equipos.find(e => e.id === id))
  const hermanos = torneos.filter(t => t.grupo === torneo.grupo)

  // Siembra: las posiciones (de v_posiciones, sin recalcular nada) del torneo
  // elegido. Con zonas, se intercalan: 1° de cada zona, después los 2°…
  const siembraDe = cfg.siembra_de ?? torneo.id
  const tabla = posiciones.filter(p => p.torneo_id === siembraDe).sort((a, b) => a.posicion - b.posicion || a.zona.localeCompare(b.zona))
  const zonas = [...new Set(tabla.map(p => p.zona))]
  const siembra = tabla.map(p => p.equipo_id).slice(0, cfg.clasifican ?? undefined)
  const cruces = primeraRonda(siembra)

  // Rondas ya armadas: cada fecha de playoff del torneo, en orden
  const rondas = useMemo(() => fechas
    .filter(f => f.torneo_id === torneo.id && f.fase === 'playoff')
    .sort((a, b) => a.numero - b.numero)
    .map(f => ({
      fecha: f,
      partidos: partidos.filter(p => p.fecha_id === f.id).sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0))
        .map((p): PartidoRonda => ({ local: p.local_id, visitante: p.visitante_id, setsLocal: p.sets_local, setsVisitante: p.sets_visit })),
    })), [fechas, partidos, torneo.id])
  const sigue = siguienteRonda(rondas.map(r => r.partidos), guardada.tercer_puesto)

  // La próxima fecha sigue la numeración del grupo
  const idsGrupo = new Set(hermanos.map(t => t.id))
  const proximoNumero = Math.max(0, ...fechas.filter(f => idsGrupo.has(f.torneo_id)).map(f => f.numero)) + 1

  async function diaSugerido(): Promise<string | null> {
    if (soloLectura) return null
    const r = await fechasSugeridas(torneo.id, 1, new Date().toISOString().slice(0, 10)).catch(() => null)
    return r?.ok ? fechasDeFilas(r.data)[0] ?? null : null
  }

  function armar(clave: string, lista: { local: number; visitante: number | null }[], ok: string) {
    correr(clave, async () => {
      const dia = await diaSugerido()
      const horas = horariosPorDefecto(lista.filter(p => p.visitante !== null).length)
      let h = 0
      return guardarFixture({
        torneoId: torneo.id, fase: 'playoff', reemplazar: false, partidosQuitados: [],
        fechas: [{ numero: proximoNumero, dia, partidos: lista.map(p => ({ local: p.local, visitante: p.visitante, horario: p.visitante === null ? null : horas[h++] })) }],
      })
    }, { ok })
  }

  const nombreEq = (id: number | null) => equipo(id)?.nombre ?? '?'
  const semillaDe = (id: number) => siembra.indexOf(id) + 1

  return (
    <Tarjeta titulo={`Playoff · ${torneo.nombre}`} extra={<Pill tipo={guardada.activo ? 'on' : 'off'}>{guardada.activo ? 'ACTIVO' : 'APAGADO'}</Pill>}>
      <div className="pila">
        <span className="tog"><Interruptor activo={cfg.activo} etiqueta="Playoff activo" onCambio={v => set('activo', v)} /> Activo (si se apaga, el sitio no muestra su llave)</span>
        <div className="row">
          <Campo etiqueta="Las posiciones de qué torneo arman la llave" style={{ flex: '2 1 240px' }}>
            <select value={cfg.siembra_de ?? torneo.id} onChange={e => set('siembra_de', Number(e.target.value) === torneo.id ? null : Number(e.target.value))}>
              {hermanos.map(t => <option key={t.id} value={t.id}>{t.id === torneo.id ? `Este torneo (${t.nombre})` : t.nombre}</option>)}
            </select>
          </Campo>
          <Campo etiqueta="Cuántos clasifican" style={{ flex: '1 1 150px' }}>
            <select value={cfg.clasifican ?? ''} onChange={e => set('clasifican', e.target.value ? Number(e.target.value) : null)}>
              <option value="">Todos ({tabla.length})</option>
              {Array.from({ length: Math.max(0, tabla.length - 2) }, (_, i) => i + 2).map(n => <option key={n} value={n}>{n}</option>)}
            </select>
          </Campo>
        </div>
        <div className="row">
          <Campo etiqueta="Cruce" style={{ flex: '2 1 240px' }}>
            <input value="1 contra el último (con cantidad impar, el mejor pasa directo)" readOnly />
          </Campo>
          <Campo etiqueta="Rondas al mejor de" style={{ flex: '1 1 120px' }}>
            <select value={cfg.mejor_de} onChange={e => set('mejor_de', Number(e.target.value))}><option value={3}>3 sets</option><option value={5}>5 sets</option></select>
          </Campo>
          <Campo etiqueta="Final al mejor de" style={{ flex: '1 1 120px' }}>
            <select value={cfg.mejor_de_final} onChange={e => set('mejor_de_final', Number(e.target.value))}><option value={3}>3 sets</option><option value={5}>5 sets</option></select>
          </Campo>
        </div>
        <span className="tog"><Interruptor activo={cfg.tercer_puesto} etiqueta="Se juega el tercer puesto" onCambio={v => set('tercer_puesto', v)} /> Se juega el tercer puesto (los perdedores de las semis)</span>
        <div className="row">
          <Boton variante="pri" className="fijo" disabled={!cambio} cargando={ocupado('guardar')} onClick={() => correr('guardar', () => guardarPlayoff(torneo.id, cfg), { ok: 'Playoff guardado' })}>Guardar</Boton>
          <span style={{ flex: 1 }} />
          <Boton variante="danger" chico className="fijo" disabled={pendiente} cargando={ocupado('quitar')} trabajando="Quitando…" onClick={async () => {
            if (await confirmar({ titulo: 'Quitar el playoff', mensaje: `${torneo.nombre} deja de tener playoff y el sitio no muestra su llave. Las fechas y partidos ya armados no se borran.`, confirmar: 'Quitar', peligro: true }))
              correr('quitar', () => guardarPlayoff(torneo.id, null), { ok: 'Playoff quitado' })
          }}>Quitar playoff</Boton>
        </div>

        <div className="grupo" style={{ marginTop: 8 }}>Así queda la llave con las posiciones de hoy</div>
        {siembra.length < 2 ? <Vacio>Todavía no hay tabla para armar la llave.</Vacio> : (
          <>
            {zonas.length > 1 && <p className="hint" style={{ margin: 0 }}>La tabla tiene zonas: se intercalan los 1° de cada zona, después los 2°, y así.</p>}
            <div className="llave-prev">
              <b className="muted">{nombreRonda(cruces.length)}</b>
              {cruces.map(c => (
                <div key={c.semillaLocal} className="cruce-prev">
                  <LadoPrev semilla={c.semillaLocal} eq={equipo(c.local)} />
                  {c.visitante === null
                    ? <span className="muted" style={{ fontSize: 12.5 }}>pasa directo</span>
                    : <><span className="muted">vs</span><LadoPrev semilla={c.semillaVisitante!} eq={equipo(c.visitante)} /></>}
                </div>
              ))}
            </div>
          </>
        )}

        <div className="grupo" style={{ marginTop: 8 }}>Rondas</div>
        {rondas.length === 0 ? (
          <div className="row" style={{ alignItems: 'center' }}>
            <p className="hint" style={{ margin: 0, flex: '2 1 240px' }}>Todavía no se armó ninguna ronda. La primera se arma con la llave de arriba, como fecha {proximoNumero}. Después se puede editar en Torneos → Fixture.</p>
            <Boton variante="pri" className="fijo" disabled={siembra.length < 2 || cambio} cargando={ocupado('primera')} trabajando="Armando…"
              title={cambio ? 'Guardá la configuración primero' : undefined}
              onClick={() => armar('primera', cruces.map(c => ({ local: c.local, visitante: c.visitante })), `Primera ronda armada (fecha ${proximoNumero})`)}>
              Generar primera ronda
            </Boton>
          </div>
        ) : (
          <>
            {rondas.map(r => (
              <div key={r.fecha.id} className="ronda-prev">
                <b>Fecha {r.fecha.numero}{r.fecha.dia ? ` · ${fechaCortaConDia(r.fecha.dia)}` : ''}</b>
                <span className="muted" style={{ fontSize: 12.5 }}>
                  {r.partidos.map(p => (p.visitante === null ? `${nombreEq(p.local)} libre` : `${nombreEq(p.local)} ${p.setsLocal ?? '–'}-${p.setsVisitante ?? '–'} ${nombreEq(p.visitante)}`)).join(' · ')}
                </span>
              </div>
            ))}
            {sigue.tipo === 'faltan' && (
              <div className="infobox">Para armar la ronda siguiente falta cargar: {sigue.faltan.map(p => `${nombreEq(p.local)} vs ${nombreEq(p.visitante)}`).join(', ')}.</div>
            )}
            {sigue.tipo === 'terminado' && (
              <div className="okbox">Terminado. Campeón: <b>{nombreEq(sigue.campeon)}</b>{sigue.subcampeon !== null ? `; segundo: ${nombreEq(sigue.subcampeon)}` : ''}. Cargalo en Torneos → Campeones para que tenga su estrella.</div>
            )}
            {sigue.tipo === 'ronda' && (
              <div className="row" style={{ alignItems: 'center', marginTop: 8 }}>
                <p className="hint" style={{ margin: 0, flex: '2 1 240px' }}>
                  {sigue.nombre}: {sigue.partidos.map(p => `${nombreEq(p.local)} vs ${nombreEq(p.visitante)}`).join(' · ')}{sigue.partidos.length === 2 && sigue.nombre === 'Final' ? ' (el segundo es el tercer puesto)' : ''}
                </p>
                <Boton variante="pri" className="fijo" cargando={ocupado('siguiente')} trabajando="Armando…"
                  onClick={() => armar('siguiente', sigue.partidos, `${sigue.nombre} armada (fecha ${proximoNumero})`)}>
                  Armar {sigue.nombre.toLowerCase()}
                </Boton>
              </div>
            )}
            {rondas.length > 0 && semillaDe(rondas[0].partidos[0]?.local ?? -1) === 0 && (
              <p className="hint" style={{ marginTop: 6 }}>La primera ronda no coincide con la siembra de hoy (puede haberse armado antes de cerrar la tabla). Las rondas siguientes salen de los resultados, no de la tabla.</p>
            )}
          </>
        )}
      </div>
    </Tarjeta>
  )
}

function LadoPrev({ semilla, eq }: { semilla: number; eq?: EquipoAdmin }) {
  return (
    <span className="lado-prev">
      <span className="sem">{semilla}°</span>
      <Escudo nombre={eq?.nombre ?? '?'} color={eq?.color} logo={eq?.logo} tamano="sm" />
      <b>{eq?.nombre ?? '?'}</b>
    </span>
  )
}
