'use client'

import { useEffect, useMemo, useState } from 'react'
import type { PantallaTorneos, TorneoAdmin } from '@/lib/admin/datos'
import { Encabezado } from '@/components/admin/shell'
import { Boton, Campo, Escudo, Esqueleto, Interruptor, InterruptorAccion, Modal, Pill, Tarjeta, Vacio, useAccion } from '@/components/admin/ui'
import { normalizarInfoBorrado, type InfoBorrado } from '@/lib/admin/borrado'
import {
  ajustarAlDia, calcularJornadas, CATEGORIAS, DIAS_ISO, fechaCortaConDia, nombreDia, FRECUENCIAS, FRECUENCIA_QUINCENAL,
  FRECUENCIA_SEMANAL, nombreCategoria, sumarDias, type HorarioTorneo, type Jornada,
} from '@/lib/horarios/esquema'
import {
  armarCopas, borrarTorneo, cambiarBanderaTorneo, infoBorradoTorneo, jornadasDelTorneo, cambiarZonaInscripcion, crearEquipoEInscribir, crearTorneo,
  editarTorneo, guardarPalmares, inscribirEquipo, quitarInscripcion, type DatosTorneo,
} from '@/app/admin/(panel)/torneos/acciones'
import { EditorFixture } from './editor-fixture'

type Dialogo =
  | { tipo: 'torneo'; torneo?: TorneoAdmin }
  | { tipo: 'inscripciones'; torneo: TorneoAdmin }
  | { tipo: 'copas'; torneo: TorneoAdmin }
  | { tipo: 'fixture'; torneo: TorneoAdmin }
  | { tipo: 'palmares'; torneo: TorneoAdmin }
  | null

export function TorneosPantalla(props: PantallaTorneos & { soloLectura?: boolean }) {
  const { torneos, inscripciones, fechas, partidos } = props
  const [dialogo, setDialogo] = useState<Dialogo>(null)
  const acc = useAccion(props.soloLectura)
  const { correr, ocupado } = acc

  const grupos = useMemo(() => [...new Set(torneos.map(t => t.grupo))], [torneos])

  const resumen = (t: TorneoAdmin) => {
    const fs = fechas.filter(f => f.torneo_id === t.id)
    const ids = new Set(fs.map(f => f.id))
    const ps = partidos.filter(p => ids.has(p.fecha_id) && p.visitante_id !== null)
    const eq = inscripciones.filter(i => i.torneo_id === t.id)
    const zonas = [...new Set(eq.map(i => i.zona))].filter(z => z !== '-')
    return { fechas: fs.length, partidos: ps.length, conResultado: ps.filter(p => p.sets_local !== null).length, equipos: eq.length, zonas }
  }

  return (
    <>
      <Encabezado titulo="Torneos">
        <Boton variante="pri" onClick={() => setDialogo({ tipo: 'torneo' })}>Nuevo torneo</Boton>
      </Encabezado>
      <div className="wrap">
        <Tarjeta titulo="Torneos">
          <p className="hint">
            Los torneos con el mismo grupo se muestran juntos en el sitio, una pestaña por tabla (como el Verano masculino y femenino).
            <b> Activo</b> es “se está jugando”; <b>visible</b> es “se ve en el sitio”. Un torneo terminado queda inactivo y visible.
          </p>
          {torneos.length === 0 && <Vacio>Todavía no hay torneos. Tocá “Nuevo torneo”.</Vacio>}
          {grupos.map(g => (
            <div key={g}>
              <div className="grupo">{g}</div>
              {torneos.filter(t => t.grupo === g).map(t => {
                const r = resumen(t)
                const padre = torneos.find(x => x.id === t.hereda_de)
                const campeon = props.palmares.find(p => p.torneo_id === t.id && p.puesto === 1)
                const eqCampeon = props.equipos.find(e => e.id === campeon?.equipo_id)
                return (
                  <article key={t.id} className="tourn">
                    <div className="hd">
                      <h3>{t.nombre}</h3>
                      <Pill tipo={t.activo ? 'on' : 'off'}>{t.activo ? 'SE ESTÁ JUGANDO' : 'NO ACTIVO'}</Pill>
                      {!t.visible && <Pill tipo="warnp">OCULTO</Pill>}
                      <span className="sp" />
                      <div className="acciones">
                        <Boton chico onClick={() => setDialogo({ tipo: 'inscripciones', torneo: t })}>Equipos</Boton>
                        <Boton chico onClick={() => setDialogo({ tipo: 'fixture', torneo: t })}>Fixture</Boton>
                        {r.zonas.length > 0 && <Boton chico onClick={() => setDialogo({ tipo: 'copas', torneo: t })}>Armar copas</Boton>}
                        <Boton chico onClick={() => setDialogo({ tipo: 'palmares', torneo: t })}>Campeones</Boton>
                        <Boton chico onClick={() => setDialogo({ tipo: 'torneo', torneo: t })}>Editar</Boton>
                      </div>
                    </div>
                    <div className="muted" style={{ fontSize: 12.5, marginTop: 4 }}>
                      {t.tipo === 'eliminacion' ? 'Eliminación' : 'Liga'} · orden {t.orden} · {r.equipos} equipos
                      {r.zonas.length > 0 ? ` en zonas ${r.zonas.join(', ')}` : ''} · {r.fechas} fechas · {r.conResultado} de {r.partidos} partidos con resultado
                      {padre ? ` · arrastra los puntos de ${padre.nombre}` : ''}
                      {eqCampeon ? ` · campeón: ${eqCampeon.nombre}` : ''}
                    </div>
                    {t.orden > 1 && !t.hereda_de && (
                      <div className="infobox">No arrastra puntos de ningún torneo. Si es una copa, la tabla va a mostrar solo los partidos de la copa: revisá “Editar”.</div>
                    )}
                    <div className="toggles">
                      <span className="tog">
                        <InterruptorAccion activo={t.activo} etiqueta={`${t.nombre}: se está jugando`} soloLectura={props.soloLectura}
                          accion={v => cambiarBanderaTorneo(t.id, 'activo', v)} mensaje={v => (v ? `${t.nombre}: se está jugando` : `${t.nombre}: ya no está activo`)} />
                        Se está jugando
                      </span>
                      <span className="tog">
                        <InterruptorAccion activo={t.visible} etiqueta={`${t.nombre}: visible en el sitio`} soloLectura={props.soloLectura}
                          accion={v => cambiarBanderaTorneo(t.id, 'visible', v)} mensaje={v => (v ? `${t.nombre} se ve en el sitio` : `${t.nombre} oculto del sitio`)} />
                        Visible en el sitio
                      </span>
                    </div>
                  </article>
                )
              })}
            </div>
          ))}
        </Tarjeta>
      </div>

      {dialogo?.tipo === 'torneo' && (
        <FormTorneo torneo={dialogo.torneo} torneos={torneos} onCerrar={() => setDialogo(null)} guardando={ocupado('torneo')} soloLectura={props.soloLectura}
          horarios={dialogo.torneo ? props.horarios.filter(h => h.torneo_id === dialogo.torneo!.id) : []}
          onGuardar={(d, horarios) => correr('torneo',
            () => (dialogo.torneo ? editarTorneo(dialogo.torneo.id, d, horarios) : crearTorneo(d, horarios)),
            { ok: dialogo.torneo ? 'Torneo guardado' : `${d.nombre} creado`, alTerminar: () => setDialogo(null) }
          )} />
      )}
      {dialogo?.tipo === 'inscripciones' && <Inscripciones {...props} torneo={dialogo.torneo} acc={acc} onCerrar={() => setDialogo(null)} />}
      {dialogo?.tipo === 'copas' && <ArmarCopas {...props} torneo={dialogo.torneo} acc={acc} onCerrar={() => setDialogo(null)} />}
      {dialogo?.tipo === 'palmares' && <Palmares {...props} torneo={dialogo.torneo} acc={acc} onCerrar={() => setDialogo(null)} />}
      {dialogo?.tipo === 'fixture' && <EditorFixture {...props} torneo={dialogo.torneo} onCerrar={() => setDialogo(null)} />}
    </>
  )
}

type Acc = ReturnType<typeof useAccion>

// --- Formulario de torneo -------------------------------------------------------------

function FormTorneo({ torneo, torneos, horarios, onCerrar, onGuardar, guardando, soloLectura }: {
  torneo?: TorneoAdmin; torneos: TorneoAdmin[]; horarios: HorarioTorneo[]; onCerrar: () => void
  onGuardar: (d: DatosTorneo, horarios: HorarioTorneo[]) => void; guardando: boolean; soloLectura?: boolean
}) {
  const [filas, setFilas] = useState<HorarioTorneo[]>(horarios)
  const grupos = [...new Set(torneos.map(t => t.grupo))]
  const anio = new Date().getFullYear()
  const [d, setD] = useState<DatosTorneo>(() => torneo ? {
    nombre: torneo.nombre, temporada: torneo.temporada, grupo: torneo.grupo, tipo: torneo.tipo === 'eliminacion' ? 'eliminacion' : 'liga',
    orden: torneo.orden, hereda_de: torneo.hereda_de, pts_g20: torneo.pts_g20, pts_g21: torneo.pts_g21, pts_p12: torneo.pts_p12,
    pts_p02: torneo.pts_p02, activo: torneo.activo, visible: torneo.visible, categoria: torneo.categoria ?? 'mixto',
  } : {
    nombre: '', temporada: anio + 1, grupo: grupos[0] ?? '', tipo: 'liga', orden: 1, hereda_de: null,
    pts_g20: 6, pts_g21: 4, pts_p12: 2, pts_p02: 1, activo: false, visible: false, categoria: 'mixto',
  })
  const [grupoNuevo, setGrupoNuevo] = useState(grupos.length === 0)
  const set = <K extends keyof DatosTorneo>(k: K, v: DatosTorneo[K]) => setD(prev => ({ ...prev, [k]: v }))
  const hermanos = torneos.filter(t => t.grupo === d.grupo && t.id !== torneo?.id)
  const num = (v: string) => (v === '' ? 0 : Number(v))

  return (
    <Modal abierto titulo={torneo ? `Editar ${torneo.nombre}` : 'Nuevo torneo'} onCerrar={onCerrar}
      pie={<><Boton onClick={onCerrar} disabled={guardando}>Cancelar</Boton><Boton variante="pri" cargando={guardando} trabajando={torneo ? 'Guardando…' : 'Creando…'} onClick={() => onGuardar(d, filas)}>{torneo ? 'Guardar' : 'Crear'}</Boton></>}>
      <div className="pila">
        <div className="row">
          <Campo etiqueta="Nombre" style={{ flex: '2 1 220px' }}><input value={d.nombre} onChange={e => set('nombre', e.target.value)} placeholder="Verano Masculino 2027" /></Campo>
          <Campo etiqueta="Temporada" style={{ flex: '0 1 120px' }}><input type="number" inputMode="numeric" value={d.temporada} onChange={e => set('temporada', num(e.target.value))} /></Campo>
        </div>
        <Campo etiqueta="¿Con qué otros torneos se muestra junto? (grupo)" ayuda="Los del mismo grupo van juntos en el sitio, una pestaña por tabla.">
          {grupoNuevo ? (
            <input value={d.grupo} onChange={e => set('grupo', e.target.value)} placeholder="Verano 2027" />
          ) : (
            <select value={d.grupo} onChange={e => { if (e.target.value === '__nuevo') { setGrupoNuevo(true); set('grupo', '') } else set('grupo', e.target.value) }}>
              {grupos.map(g => <option key={g} value={g}>{g}</option>)}
              <option value="__nuevo">+ Crear un grupo nuevo…</option>
            </select>
          )}
        </Campo>
        <div className="row">
          <Campo etiqueta="Categoría" ayuda="Se ve como etiqueta en las próximas jornadas">
            <select value={d.categoria} onChange={e => set('categoria', e.target.value)}>
              {CATEGORIAS.map(c => <option key={c.valor} value={c.valor}>{c.nombre}</option>)}
            </select>
          </Campo>
          <Campo etiqueta="Tipo"><select value={d.tipo} onChange={e => set('tipo', e.target.value as DatosTorneo['tipo'])}><option value="liga">Liga</option><option value="eliminacion">Eliminación</option></select></Campo>
          <Campo etiqueta="Orden dentro del grupo" ayuda="1 es la fase que arranca"><input type="number" min={1} inputMode="numeric" value={d.orden} onChange={e => set('orden', num(e.target.value))} /></Campo>
        </div>
        <Campo etiqueta={<b style={{ color: 'var(--ink)' }}>¿Arrastra los puntos de qué torneo?</b>}
          ayuda="Las copas arrastran los partidos de la clasificación entre equipos que quedaron en la misma copa. Si queda en 'de ninguno', la tabla de la copa muestra solo los partidos de la copa.">
          <select value={d.hereda_de ?? ''} onChange={e => set('hereda_de', e.target.value ? Number(e.target.value) : null)}>
            <option value="">De ninguno</option>
            {hermanos.map(t => <option key={t.id} value={t.id}>{t.nombre}</option>)}
          </select>
        </Campo>
        {d.orden > 1 && d.hereda_de === null && <div className="infobox">Este torneo no es la primera fase y no arrastra puntos. ¿Es a propósito?</div>}
        <div>
          <div className="muted" style={{ fontSize: 12, fontWeight: 500, marginBottom: 5 }}>Puntaje</div>
          <div className="row">
            <Campo etiqueta="Ganar 2-0"><input type="number" min={0} inputMode="numeric" value={d.pts_g20} onChange={e => set('pts_g20', num(e.target.value))} /></Campo>
            <Campo etiqueta="Ganar 2-1"><input type="number" min={0} inputMode="numeric" value={d.pts_g21} onChange={e => set('pts_g21', num(e.target.value))} /></Campo>
            <Campo etiqueta="Perder 1-2"><input type="number" min={0} inputMode="numeric" value={d.pts_p12} onChange={e => set('pts_p12', num(e.target.value))} /></Campo>
            <Campo etiqueta="Perder 0-2"><input type="number" min={0} inputMode="numeric" value={d.pts_p02} onChange={e => set('pts_p02', num(e.target.value))} /></Campo>
          </div>
        </div>
        <div className="toggles" style={{ marginTop: 4 }}>
          <span className="tog"><Interruptor activo={d.activo} etiqueta="Se está jugando" onCambio={v => set('activo', v)} /> Se está jugando</span>
          <span className="tog"><Interruptor activo={d.visible} etiqueta="Visible en el sitio" onCambio={v => set('visible', v)} /> Visible en el sitio</span>
        </div>
        <p className="hint" style={{ margin: 0 }}>Un torneo terminado queda “no activo” y visible, como toda la temporada 2026.</p>
        <DiasYHorarios torneo={torneo} filas={filas} setFilas={setFilas} guardados={horarios} soloLectura={soloLectura} />
        {torneo && <ZonaPeligro torneo={torneo} torneos={torneos} soloLectura={soloLectura} onBorrado={onCerrar} />}
      </div>
    </Modal>
  )
}

// --- Días y horarios (T5) -------------------------------------------------------------

const hoyIso = () => new Date().toISOString().slice(0, 10)

function DiasYHorarios({ torneo, filas, setFilas, guardados, soloLectura }: {
  torneo?: TorneoAdmin; filas: HorarioTorneo[]; setFilas: (f: HorarioTorneo[]) => void; guardados: HorarioTorneo[]; soloLectura?: boolean
}) {
  const cambiar = (i: number, cambio: Partial<HorarioTorneo>) => setFilas(filas.map((f, j) => (j === i ? { ...f, ...cambio } : f)))
  const quitar = (i: number) => setFilas(filas.filter((_, j) => j !== i))
  const agregar = () => setFilas([...filas, { dia_semana: 6, hora: '13:30', lugar: null, frecuencia: FRECUENCIA_SEMANAL, desde_el: null }])

  // Próximos 6 días de juego con lo que está en el formulario
  const desde = hoyIso()
  const calculadas = calcularJornadas(filas, desde, 6)
  const sinCambios = JSON.stringify(filas.map(limpiarFila)) === JSON.stringify(guardados.map(limpiarFila))

  // Con lo guardado, lo que calcula la base (jornadas_entre): sirve para
  // confirmar que el panel y la base entienden lo mismo
  const [base, setBase] = useState<Jornada[] | null>(null)
  useEffect(() => {
    if (!torneo || soloLectura || guardados.length === 0) return
    let vivo = true
    jornadasDelTorneo(torneo.id, desde, sumarDias(desde, 120))
      .then(r => { if (vivo && r.ok) setBase(r.data.slice(0, 6)) })
      .catch(() => {})
    return () => { vivo = false }
  }, [torneo, soloLectura, guardados.length, desde])
  const difiere = sinCambios && base !== null && base.length > 0 &&
    base.map(j => j.dia.slice(0, 10)).join() !== calcularJornadas(guardados, desde, base.length).map(j => j.dia).join()

  return (
    <div>
      <div className="grupo" style={{ marginTop: 6 }}>Días y horarios</div>
      <p className="hint" style={{ marginTop: 0 }}>
        Cuándo se juega este torneo. Lugar vacío = el lugar por defecto (Ajustes). Para el Verano: el masculino sábado semana
        por medio desde el 9/1 y domingo semana por medio desde el 17/1; el femenino al revés.
      </p>
      {filas.length === 0 && <p className="hint">Todavía no tiene días cargados.</p>}
      <div className="pila">
        {filas.map((f, i) => {
          const ajuste = f.frecuencia === FRECUENCIA_QUINCENAL && f.desde_el ? ajustarAlDia(f.desde_el, f.dia_semana) : null
          return (
            <div key={i} className="horario">
              <div className="row">
                <Campo etiqueta="Día" style={{ flex: '1 1 120px' }}>
                  <select value={f.dia_semana} onChange={e => cambiar(i, { dia_semana: Number(e.target.value) })}>
                    {DIAS_ISO.map(n => <option key={n} value={n}>{nombreDia(n)[0].toUpperCase() + nombreDia(n).slice(1)}</option>)}
                  </select>
                </Campo>
                <Campo etiqueta="Hora" style={{ flex: '0 1 100px' }}><input value={f.hora} inputMode="numeric" placeholder="13:30" onChange={e => cambiar(i, { hora: e.target.value })} /></Campo>
                <Campo etiqueta="Lugar (opcional)" style={{ flex: '2 1 180px' }}><input value={f.lugar ?? ''} placeholder="El de siempre" onChange={e => cambiar(i, { lugar: e.target.value })} /></Campo>
              </div>
              <div className="row" style={{ marginTop: 8, alignItems: 'flex-end' }}>
                <Campo etiqueta="Cada cuánto" style={{ flex: '1 1 160px' }}>
                  <select value={f.frecuencia} onChange={e => cambiar(i, { frecuencia: e.target.value })}>
                    {FRECUENCIAS.map(x => <option key={x.valor} value={x.valor}>{x.nombre}</option>)}
                  </select>
                </Campo>
                {f.frecuencia === FRECUENCIA_QUINCENAL && (
                  <Campo etiqueta={`A partir del ${nombreDia(f.dia_semana)}`} style={{ flex: '1 1 160px' }}>
                    <input type="date" value={f.desde_el ?? ''} onChange={e => cambiar(i, { desde_el: e.target.value || null })} />
                  </Campo>
                )}
                <Boton chico variante="danger" className="fijo" onClick={() => quitar(i)} aria-label={`Quitar el horario ${i + 1}`}>Quitar</Boton>
              </div>
              {ajuste && !ajuste.cae && (
                <div className="warnbox" style={{ marginBottom: 0 }}>
                  El {fechaCortaConDia(f.desde_el!)} no es {nombreDia(f.dia_semana)}.{' '}
                  <button type="button" className="enlace" onClick={() => cambiar(i, { desde_el: ajuste.sugerida })}>Usar el {fechaCortaConDia(ajuste.sugerida)}</button>
                </div>
              )}
              {f.frecuencia === FRECUENCIA_QUINCENAL && !f.desde_el && <div className="infobox" style={{ marginBottom: 0 }}>Poné a partir de qué fecha, así se sabe qué semana toca.</div>}
            </div>
          )
        })}
      </div>
      <Boton chico onClick={agregar} style={{ marginTop: 8 }}>+ Agregar día</Boton>

      {filas.length > 0 && (
        <div style={{ marginTop: 12 }}>
          <div className="muted" style={{ fontSize: 12, fontWeight: 500, marginBottom: 6 }}>
            Próximos días de juego{sinCambios ? '' : ' (con los cambios, todavía sin guardar)'}
          </div>
          {calculadas.length === 0 ? <p className="hint" style={{ margin: 0 }}>Con estos datos no sale ningún día en los próximos meses.</p> : (
            <div className="jornadas">
              {calculadas.map(j => <span key={j.dia + j.hora} className="chip">{fechaCortaConDia(j.dia)} · {j.hora}{j.lugar ? ` · ${j.lugar}` : ''}</span>)}
            </div>
          )}
          {difiere && (
            <div className="warnbox">
              La base calcula otros días ({base!.map(j => fechaCortaConDia(j.dia)).join(', ')}). Puede ser que el día de la semana o la
              frecuencia se guarden distinto de lo que supone el panel: avisale a Toto (está anotado en QA-TANDA2).
            </div>
          )}
        </div>
      )}
      {torneo?.categoria && <p className="hint" style={{ marginTop: 8 }}>En la portada se ve con la etiqueta {nombreCategoria(torneo.categoria)}.</p>}
    </div>
  )
}

function limpiarFila(h: HorarioTorneo) {
  return { d: h.dia_semana, h: h.hora, l: h.lugar || null, f: h.frecuencia, x: h.desde_el || null }
}

// --- Borrar un torneo (T2) -------------------------------------------------------------

function ZonaPeligro({ torneo, torneos, soloLectura, onBorrado }: { torneo: TorneoAdmin; torneos: TorneoAdmin[]; soloLectura?: boolean; onBorrado: () => void }) {
  const [abierto, setAbierto] = useState(false)
  return (
    <div className="peligro">
      <div>
        <b>Zona de peligro</b>
        <span className="hint" style={{ margin: 0, display: 'block' }}>Borrar el torneo borra sus fechas, partidos, inscripciones y todo lo que cuelga de él. No se puede deshacer.</span>
      </div>
      <Boton variante="danger" className="fijo" onClick={() => setAbierto(true)}>Borrar torneo</Boton>
      {abierto && <BorrarTorneo torneo={torneo} torneos={torneos} soloLectura={soloLectura} onCerrar={() => setAbierto(false)} onBorrado={onBorrado} />}
    </div>
  )
}

// Ejemplo para la vista previa (sin sesión no se puede leer info_borrado_torneo)
const INFO_EJEMPLO = [{ fechas: 14, partidos_jugados: 50, inscripciones: 16, sanciones: 1, campeones: 0, cuotas: 0, pagos: 0, torneos_que_heredan: 'Copa de Oro 2026, Copa de Plata 2026' }]

function BorrarTorneo({ torneo, torneos, soloLectura, onCerrar, onBorrado }: {
  torneo: TorneoAdmin; torneos: TorneoAdmin[]; soloLectura?: boolean; onCerrar: () => void; onBorrado: () => void
}) {
  const { correr, ocupado, pendiente } = useAccion(soloLectura)
  const [info, setInfo] = useState<InfoBorrado | 'cargando' | { error: string }>('cargando')
  const [escrito, setEscrito] = useState('')
  const [fallo, setFallo] = useState<string | null>(null)

  useEffect(() => {
    let vivo = true
    const pedir = soloLectura
      ? new Promise<{ ok: true; data: unknown }>(ok => setTimeout(() => ok({ ok: true, data: INFO_EJEMPLO }), 600))
      : infoBorradoTorneo(torneo.id).catch(() => ({ ok: false as const, error: 'No se pudo conectar con el servidor.' }))
    pedir.then(r => {
      if (!vivo) return
      const info = r.ok ? normalizarInfoBorrado(r.data) : null
      setInfo(r.ok ? (info ?? { error: 'la base no devolvió datos (¿sesión de administrador?).' }) : { error: r.error })
    })
    return () => { vivo = false }
  }, [torneo.id, soloLectura])

  const cargado = info !== 'cargando' && !('error' in info) ? info : null
  // Los que arrastran sus puntos: lo que diga la base y, por las dudas, lo que sabe el panel
  const herederos = [...new Set([...(cargado?.herederos ?? []), ...torneos.filter(t => t.hereda_de === torneo.id).map(t => t.nombre)])]
  const coincide = escrito.trim().toLowerCase() === torneo.nombre.trim().toLowerCase()
  const bloqueadoPorPagos = !!cargado?.tienePagos || !!fallo

  return (
    <Modal abierto titulo={`Borrar ${torneo.nombre}`} onCerrar={onCerrar}
      pie={<>
        <Boton onClick={onCerrar} disabled={pendiente}>Cancelar</Boton>
        {bloqueadoPorPagos && torneo.visible && (
          <Boton variante="pri" cargando={ocupado('ocultar')} trabajando="Ocultando…"
            onClick={() => correr('ocultar', () => cambiarBanderaTorneo(torneo.id, 'visible', false), { ok: `${torneo.nombre} oculto del sitio`, alTerminar: onCerrar })}>
            Ocultar del sitio
          </Boton>
        )}
        <Boton variante="danger" disabled={!coincide || !cargado} cargando={ocupado('borrar')} trabajando="Borrando…"
          onClick={() => { setFallo(null); correr('borrar', () => borrarTorneo(torneo.id, escrito), { ok: `${torneo.nombre} borrado`, alTerminar: onBorrado, alFallar: setFallo }) }}>
          Borrar para siempre
        </Boton>
      </>}>
      {info === 'cargando' && <><p className="hint" role="status">Revisando qué se pierde…</p><Esqueleto lineas={3} /></>}
      {info !== 'cargando' && 'error' in info && <div className="warnbox" style={{ marginTop: 0 }}>No se pudo ver qué se pierde: {info.error}</div>}
      {cargado && (
        <>
          <p style={{ margin: '0 0 6px' }}>{cargado.items.length ? 'Se pierde para siempre:' : 'El torneo está vacío: no tiene fechas, equipos ni resultados.'}</p>
          {cargado.items.length > 0 && (
            <ul style={{ margin: '0 0 10px', paddingLeft: 20 }}>
              {cargado.items.map(i => <li key={i.clave}><b>{i.cantidad.toLocaleString('es-AR')}</b> {i.etiqueta}</li>)}
            </ul>
          )}
        </>
      )}
      {herederos.map(h => (
        <div key={h} className="warnbox" style={{ marginTop: 0, marginBottom: 8 }}>Las tablas de <b>{h}</b> dejan de arrastrar los puntos de este torneo.</div>
      ))}
      {cargado?.tienePagos && (
        <div className="warnbox" style={{ marginTop: 0, marginBottom: 8 }}>Este torneo tiene pagos registrados: la base no deja borrarlo para no perder la plata cargada. Podés ocultarlo del sitio.</div>
      )}
      {fallo && <div className="warnbox" role="alert" style={{ marginTop: 0, marginBottom: 8 }}>{fallo}{torneo.visible ? ' Si querés que no se vea, ocultalo del sitio.' : ''}</div>}
      <Campo etiqueta={<>Para confirmar, escribí <b style={{ color: 'var(--ink)' }}>{torneo.nombre}</b></>}>
        <input value={escrito} onChange={e => setEscrito(e.target.value)} autoComplete="off" spellCheck={false} />
      </Campo>
    </Modal>
  )
}

// --- Inscripciones -------------------------------------------------------------------

function Inscripciones({ torneo, equipos, inscripciones, acc, onCerrar }: PantallaTorneos & { torneo: TorneoAdmin; acc: Acc; onCerrar: () => void }) {
  const { correr, ocupado, pendiente } = acc
  const delTorneo = inscripciones.filter(i => i.torneo_id === torneo.id)
  const zonas = [...new Set(delTorneo.map(i => i.zona))]
  const disponibles = equipos.filter(e => e.activo && !delTorneo.some(i => i.equipo_id === e.id))
  const [equipoId, setEquipoId] = useState<number | ''>('')
  const [zona, setZona] = useState(zonas[0] ?? '-')
  const [nuevo, setNuevo] = useState({ nombre: '', color: '#2F6F8F' })
  const eq = (id: number) => equipos.find(e => e.id === id)

  return (
    <Modal abierto ancho titulo={`Equipos de ${torneo.nombre}`} onCerrar={onCerrar} pie={<Boton onClick={onCerrar} disabled={pendiente}>Listo</Boton>}>
      <p className="hint">La zona es texto libre: “1” y “2” en la liga, “-” si el torneo no tiene zonas (el Verano).</p>
      <datalist id="zonas-torneo">{['-', '1', '2', ...zonas].filter((z, i, a) => a.indexOf(z) === i).map(z => <option key={z} value={z} />)}</datalist>
      {delTorneo.length === 0 ? <Vacio>Todavía no hay equipos inscriptos.</Vacio> : (
        <div className="scroller"><table>
          <thead><tr><th>Equipo</th><th>Zona</th><th /></tr></thead>
          <tbody>
            {delTorneo.map(i => (
              <tr key={i.id} className={ocupado(`zona-${i.id}`) || ocupado(`quitar-${i.id}`) ? 'ocupada' : undefined}>
                <td><span style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Escudo nombre={eq(i.equipo_id)?.nombre ?? '?'} color={eq(i.equipo_id)?.color} logo={eq(i.equipo_id)?.logo} tamano="sm" /><b>{eq(i.equipo_id)?.nombre}</b></span></td>
                <td style={{ width: 120 }}>
                  <input className="ctrl" list="zonas-torneo" defaultValue={i.zona} aria-label="Zona"
                    onBlur={e => { const z = e.target.value; if (z !== i.zona) correr(`zona-${i.id}`, () => cambiarZonaInscripcion(i.id, z), { ok: 'Zona cambiada' }) }} />
                  {ocupado(`zona-${i.id}`) && <span className="hint" role="status" style={{ margin: 0 }}>Guardando…</span>}
                </td>
                <td className="num"><Boton chico variante="danger" disabled={pendiente} cargando={ocupado(`quitar-${i.id}`)} trabajando="Quitando…" onClick={() => correr(`quitar-${i.id}`, () => quitarInscripcion(i.id), { ok: 'Equipo quitado del torneo' })}>Quitar</Boton></td>
              </tr>
            ))}
          </tbody>
        </table></div>
      )}
      <div className="grupo" style={{ marginTop: 16 }}>Sumar un equipo</div>
      <div className="row">
        <Campo etiqueta="Equipo" style={{ flex: '2 1 200px' }}>
          <select value={equipoId} onChange={e => setEquipoId(e.target.value ? Number(e.target.value) : '')}>
            <option value="">Elegí…</option>
            {disponibles.map(e => <option key={e.id} value={e.id}>{e.nombre}</option>)}
          </select>
        </Campo>
        <Campo etiqueta="Zona" style={{ flex: '0 1 110px' }}><input list="zonas-torneo" value={zona} onChange={e => setZona(e.target.value)} /></Campo>
        <Boton className="fijo" variante="pri" disabled={equipoId === ''} cargando={ocupado('sumar')} trabajando="Sumando…"
          onClick={() => equipoId !== '' && correr('sumar', () => inscribirEquipo(torneo.id, equipoId, zona), { ok: 'Equipo sumado', alTerminar: () => setEquipoId('') })}>Sumar</Boton>
      </div>
      <div className="grupo" style={{ marginTop: 16 }}>O crear uno nuevo</div>
      <div className="row">
        <Campo etiqueta="Nombre" style={{ flex: '2 1 200px' }}><input value={nuevo.nombre} onChange={e => setNuevo({ ...nuevo, nombre: e.target.value })} /></Campo>
        <Campo etiqueta="Color" style={{ flex: '0 1 80px' }}><input type="color" value={nuevo.color} onChange={e => setNuevo({ ...nuevo, color: e.target.value })} /></Campo>
        <Campo etiqueta="Zona" style={{ flex: '0 1 110px' }}><input list="zonas-torneo" value={zona} onChange={e => setZona(e.target.value)} /></Campo>
        <Boton className="fijo" disabled={!nuevo.nombre.trim()} cargando={ocupado('crear')} trabajando="Creando…"
          onClick={() => correr('crear', () => crearEquipoEInscribir(torneo.id, nuevo.nombre, nuevo.color, zona), { ok: `${nuevo.nombre} creado y sumado`, alTerminar: () => setNuevo({ nombre: '', color: '#2F6F8F' }) })}>Crear y sumar</Boton>
      </div>
      <p className="hint" style={{ marginTop: 8 }}>El escudo se sube después, en Equipos.</p>
    </Modal>
  )
}

// --- Armar copas desde una clasificación ------------------------------------------------

function ArmarCopas({ torneo, torneos, posiciones, equipos, acc, onCerrar }: PantallaTorneos & { torneo: TorneoAdmin; acc: Acc; onCerrar: () => void }) {
  const { correr, ocupado, pendiente } = acc
  const destinos = torneos.filter(t => t.grupo === torneo.grupo && t.id !== torneo.id)
  const porNombre = (re: RegExp) => destinos.find(t => re.test(t.nombre))?.id
  const [n, setN] = useState(4)
  const [oro, setOro] = useState<number | ''>(porNombre(/oro/i) ?? destinos[0]?.id ?? '')
  const [plata, setPlata] = useState<number | ''>(porNombre(/plata/i) ?? destinos[1]?.id ?? '')
  const tabla = posiciones.filter(p => p.torneo_id === torneo.id)
  const zonas = [...new Set(tabla.map(p => p.zona))]
  const nombre = (id: number) => equipos.find(e => e.id === id)?.nombre ?? '?'

  return (
    <Modal abierto ancho titulo={`Armar copas desde ${torneo.nombre}`} onCerrar={onCerrar}
      pie={<>
        <Boton onClick={onCerrar} disabled={pendiente}>Cancelar</Boton>
        <Boton variante="pri" disabled={oro === '' || plata === '' || tabla.length === 0} cargando={ocupado('copas')} trabajando="Armando copas…"
          onClick={() => oro !== '' && plata !== '' && correr('copas', () => armarCopas(torneo.id, n, oro, plata), { ok: 'Copas armadas: equipos y planteles copiados', alTerminar: onCerrar })}>
          Confirmar
        </Boton>
      </>}>
      <p className="hint">Toma los mejores de cada zona según la tabla y los inscribe en la Copa de Oro; el resto, en la de Plata. Copia el plantel de cada equipo y no duplica lo que ya esté. La copa queda como una sola tabla; para el fixture de copa se usa la zona que cada equipo tenía en la clasificación.</p>
      {destinos.length < 2 && <div className="warnbox">Primero creá los dos torneos de copa en el mismo grupo ({torneo.grupo}), con “¿Arrastra los puntos de qué torneo?” apuntando a {torneo.nombre}.</div>}
      <div className="row">
        <Campo etiqueta="Pasan a Oro por zona" style={{ flex: '0 1 150px' }}><input type="number" min={1} inputMode="numeric" value={n} onChange={e => setN(Number(e.target.value) || 1)} /></Campo>
        <Campo etiqueta="Copa de Oro"><select value={oro} onChange={e => setOro(Number(e.target.value))}>{destinos.map(t => <option key={t.id} value={t.id}>{t.nombre}</option>)}</select></Campo>
        <Campo etiqueta="Copa de Plata"><select value={plata} onChange={e => setPlata(Number(e.target.value))}>{destinos.map(t => <option key={t.id} value={t.id}>{t.nombre}</option>)}</select></Campo>
      </div>
      {tabla.length === 0 ? <Vacio>Esta clasificación todavía no tiene tabla.</Vacio> : (
        <div className="grid" style={{ marginTop: 14, gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))' }}>
          {zonas.map(z => (
            <div key={z} className="tcard" style={{ display: 'block' }}>
              <b>Zona {z}</b>
              <ol style={{ margin: '8px 0 0', paddingLeft: 20 }}>
                {tabla.filter(p => p.zona === z).map(p => (
                  <li key={p.equipo_id} style={{ color: p.posicion <= n ? 'var(--ink)' : 'var(--muted)' }}>
                    {nombre(p.equipo_id)} <Pill tipo={p.posicion <= n ? 'on' : 'off'}>{p.posicion <= n ? 'ORO' : 'PLATA'}</Pill>
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </div>
      )}
    </Modal>
  )
}

// --- Palmarés (campeones) -----------------------------------------------------------------

function Palmares({ torneo, palmares, inscripciones, equipos, acc, onCerrar }: PantallaTorneos & { torneo: TorneoAdmin; acc: Acc; onCerrar: () => void }) {
  const { correr, ocupado, pendiente } = acc
  const inscriptos = inscripciones.filter(i => i.torneo_id === torneo.id).map(i => equipos.find(e => e.id === i.equipo_id)).filter(Boolean) as PantallaTorneos['equipos']
  const lista = inscriptos.length ? inscriptos : equipos
  const actual = (puesto: number) => palmares.find(p => p.torneo_id === torneo.id && p.puesto === puesto)?.equipo_id ?? null
  const [podio, setPodio] = useState<(number | null)[]>([actual(1), actual(2), actual(3)])

  return (
    <Modal abierto titulo={`Campeones de ${torneo.nombre}`} onCerrar={onCerrar}
      pie={<><Boton onClick={onCerrar} disabled={pendiente}>Cancelar</Boton><Boton variante="pri" cargando={ocupado('palmares')}
        onClick={() => correr('palmares', () => guardarPalmares(torneo.id, podio.map((equipoId, i) => ({ puesto: i + 1, equipoId }))), { ok: 'Campeones guardados', alTerminar: onCerrar })}>Guardar</Boton></>}>
      <p className="hint">El campeón lleva una estrella junto a su nombre en las tablas y en su página.</p>
      <div className="pila">
        {['Campeón', 'Segundo', 'Tercero'].map((etiqueta, i) => (
          <Campo key={etiqueta} etiqueta={etiqueta}>
            <select value={podio[i] ?? ''} onChange={e => setPodio(p => p.map((x, j) => (j === i ? (e.target.value ? Number(e.target.value) : null) : x)))}>
              <option value="">— sin cargar —</option>
              {lista.map(e => <option key={e.id} value={e.id}>{e.nombre}</option>)}
            </select>
          </Campo>
        ))}
      </div>
    </Modal>
  )
}
