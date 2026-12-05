'use client'

import { useMemo, useState } from 'react'
import type { JugadorAdmin, PantallaPlantel } from '@/lib/admin/datos'
import { coincide } from '@/lib/texto'
import { Encabezado } from '@/components/admin/shell'
import { SelectorTorneo } from '@/components/admin/selector-torneo'
import { Boton, Campo, Escudo, Interruptor, Modal, Pill, Spinner, Tarjeta, Vacio, useAccion, useAvisos } from '@/components/admin/ui'
import { crearJugador, editarJugador, quitarDeEquipo, sumarAEquipo, type DatosJugador } from '@/app/admin/(panel)/jugadores/acciones'

type Dialogo = { tipo: 'nuevo' } | { tipo: 'editar'; jugador: JugadorAdmin } | { tipo: 'sumar'; jugador: JugadorAdmin } | null

export function JugadoresPantalla({ torneos, torneo, equipos, inscripciones, plantel, jugadores, soloLectura, rutaBase = '/admin/jugadores' }:
  PantallaPlantel & { soloLectura?: boolean; rutaBase?: string }) {
  const { confirmar } = useAvisos()
  const { correr, ocupado, pendiente } = useAccion(soloLectura)
  const [busqueda, setBusqueda] = useState('')
  const [soloDelTorneo, setSoloDelTorneo] = useState(true)
  const [dialogo, setDialogo] = useState<Dialogo>(null)

  const equipo = (id: number) => equipos.find(e => e.id === id)
  const filasDe = (jugadorId: number) => plantel.filter(p => p.jugador_id === jugadorId)

  const lista = useMemo(() => jugadores.filter(j => {
    const filas = filasDe(j.id)
    if (soloDelTorneo && filas.length === 0 && busqueda.trim() === '') return false
    return coincide(busqueda, j.nombre, j.apodo, ...filas.map(f => equipo(f.equipo_id)?.nombre))
  }), [jugadores, plantel, busqueda, soloDelTorneo]) // eslint-disable-line react-hooks/exhaustive-deps

  const enDos = jugadores.filter(j => filasDe(j.id).length > 1).length
  const enElTorneo = new Set(plantel.map(p => p.jugador_id)).size

  // Equipos donde todavía se lo puede sumar: inscriptos en el torneo y de una zona donde no está
  const disponibles = (j: JugadorAdmin) => {
    const zonasOcupadas = new Set(filasDe(j.id).map(f => f.zona))
    return inscripciones.filter(i => !zonasOcupadas.has(i.zona)).map(i => ({ ...i, equipo: equipo(i.equipo_id) }))
  }

  async function quitar(j: JugadorAdmin, plantelId: number, nombreEquipo: string) {
    const ok = await confirmar({ titulo: 'Sacar del equipo', mensaje: `¿Sacar a ${j.nombre} de ${nombreEquipo}?`, confirmar: 'Sacar', peligro: true })
    if (ok) correr(`sacar-${plantelId}`, () => quitarDeEquipo(plantelId), { ok: `${j.nombre} ya no está en ${nombreEquipo}` })
  }

  return (
    <>
      <Encabezado titulo="Lista de buena fe">
        <SelectorTorneo torneos={torneos} actual={torneo} ruta={rutaBase} />
        <Boton variante="pri" onClick={() => setDialogo({ tipo: 'nuevo' })}>Nuevo jugador</Boton>
      </Encabezado>
      <div className="wrap">
        <Tarjeta titulo="Lista de buena fe" extra={<>
          <Pill>{enElTorneo} en este torneo</Pill>
          {enDos > 0 && <Pill tipo="warnp">{enDos} en dos equipos</Pill>}
        </>}>
          <p className="hint">Un jugador puede estar en dos equipos siempre que sean de zonas distintas: el panel solo ofrece equipos de zonas donde no esté. La lista es por torneo.</p>
          <div className="row" style={{ marginBottom: 12, alignItems: 'center' }}>
            <Campo etiqueta="Buscar" style={{ flex: '3 1 240px' }}>
              <input type="search" value={busqueda} onChange={e => setBusqueda(e.target.value)} placeholder="Nombre, apodo o equipo (sin importar acentos)" autoComplete="off" />
            </Campo>
            <span className="tog fijo" style={{ paddingTop: 18 }}>
              <Interruptor activo={soloDelTorneo} etiqueta="Solo los de este torneo" onCambio={setSoloDelTorneo} /> Solo los de este torneo
            </span>
          </div>
          {lista.length === 0 ? <Vacio>Ningún jugador coincide con la búsqueda.</Vacio> : (
            <div className="scroller"><table>
              <thead><tr><th>Jugador</th><th>Apodo</th><th className="num">N°</th><th>Equipos</th><th className="num">MVP</th><th className="num">Sanc.</th><th /></tr></thead>
              <tbody>
                {lista.map(j => {
                  const filas = filasDe(j.id)
                  const libres = disponibles(j)
                  return (
                    <tr key={j.id}>
                      <td><b>{j.nombre}</b>{!j.activo && <> <Pill>INACTIVO</Pill></>}</td>
                      <td className="muted">{j.apodo || '—'}</td>
                      <td className="num">{j.numero ?? '—'}</td>
                      <td>
                        <span style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                          {filas.map(f => {
                            const e = equipo(f.equipo_id)
                            return (
                              <span key={f.id} className="chip" aria-busy={ocupado(`sacar-${f.id}`) || undefined} style={ocupado(`sacar-${f.id}`) ? { opacity: .6 } : undefined}>
                                <Escudo nombre={e?.nombre ?? '?'} color={e?.color} logo={e?.logo} tamano="sm" />
                                <b>{e?.nombre}</b>{f.zona !== '-' && <span className="z">{f.zona}</span>}
                                {ocupado(`sacar-${f.id}`)
                                  ? <span style={{ display: 'inline-flex', padding: '0 6px' }} role="status" aria-label="Sacando…"><Spinner /></span>
                                  : <button type="button" disabled={pendiente} aria-label={`Sacar de ${e?.nombre}`} title="Sacar de este equipo" onClick={() => quitar(j, f.id, e?.nombre ?? '')}>×</button>}
                              </span>
                            )
                          })}
                          {torneo && (libres.length
                            ? <Boton chico onClick={() => setDialogo({ tipo: 'sumar', jugador: j })}>+ equipo</Boton>
                            : filas.length > 0 && <Pill title="Ya está en un equipo de cada zona">SIN CUPO</Pill>)}
                        </span>
                      </td>
                      <td className="num">{j.mvps || '—'}</td>
                      <td className="num">{j.sanciones ? <Pill tipo="due">{j.sanciones}</Pill> : '—'}</td>
                      <td className="num"><Boton chico onClick={() => setDialogo({ tipo: 'editar', jugador: j })}>Editar</Boton></td>
                    </tr>
                  )
                })}
              </tbody>
            </table></div>
          )}
        </Tarjeta>
      </div>

      {(dialogo?.tipo === 'nuevo' || dialogo?.tipo === 'editar') && (
        <FormJugador
          jugador={dialogo.tipo === 'editar' ? dialogo.jugador : null}
          equiposDelTorneo={inscripciones.map(i => ({ id: i.equipo_id, nombre: equipo(i.equipo_id)?.nombre ?? '?', zona: i.zona }))}
          onCerrar={() => setDialogo(null)}
          guardando={ocupado('guardar')}
          onGuardar={(d, equipoId) => correr('guardar',
            () => (dialogo.tipo === 'editar' ? editarJugador(dialogo.jugador.id, d) : crearJugador(d, torneo?.id ?? null, equipoId)),
            { ok: dialogo.tipo === 'editar' ? 'Jugador guardado' : `${d.nombre} agregado`, alTerminar: () => setDialogo(null) }
          )}
        />
      )}
      {dialogo?.tipo === 'sumar' && torneo && (
        <SumarAEquipo jugador={dialogo.jugador} ocupados={filasDe(dialogo.jugador.id).map(f => `${equipo(f.equipo_id)?.nombre} (zona ${f.zona})`)}
          opciones={disponibles(dialogo.jugador).map(i => ({ id: i.equipo_id, nombre: i.equipo?.nombre ?? '?', zona: i.zona }))}
          onCerrar={() => setDialogo(null)} sumando={ocupado('sumar')}
          onSumar={equipoId => correr('sumar', () => sumarAEquipo(torneo.id, dialogo.jugador.id, equipoId), { ok: `${dialogo.jugador.nombre} sumado`, alTerminar: () => setDialogo(null) })} />
      )}
    </>
  )
}

function FormJugador({ jugador, equiposDelTorneo, onCerrar, onGuardar, guardando }: {
  jugador: JugadorAdmin | null
  equiposDelTorneo: { id: number; nombre: string; zona: string }[]
  onCerrar: () => void
  guardando: boolean
  onGuardar: (d: DatosJugador, equipoId: number | null) => void
}) {
  const [d, setD] = useState<DatosJugador>({ nombre: jugador?.nombre ?? '', apodo: jugador?.apodo ?? '', numero: jugador?.numero ?? null, activo: jugador?.activo ?? true })
  const [equipoId, setEquipoId] = useState<number | null>(null)
  return (
    <Modal abierto titulo={jugador ? `Editar ${jugador.nombre}` : 'Nuevo jugador'} onCerrar={onCerrar}
      pie={<><Boton onClick={onCerrar} disabled={guardando}>Cancelar</Boton><Boton variante="pri" cargando={guardando} trabajando={jugador ? 'Guardando…' : 'Creando…'} onClick={() => onGuardar(d, equipoId)}>{jugador ? 'Guardar' : 'Crear'}</Boton></>}>
      <div className="pila">
        <Campo etiqueta="Nombre y apellido"><input value={d.nombre} onChange={e => setD({ ...d, nombre: e.target.value })} /></Campo>
        <div className="row">
          <Campo etiqueta="Apodo"><input value={d.apodo} placeholder="Como lo llaman" onChange={e => setD({ ...d, apodo: e.target.value })} /></Campo>
          <Campo etiqueta="Número" style={{ flex: '0 1 110px' }}>
            <input type="number" min={0} inputMode="numeric" value={d.numero ?? ''} onChange={e => setD({ ...d, numero: e.target.value === '' ? null : Number(e.target.value) })} />
          </Campo>
        </div>
        {jugador ? (
          <>
            <span className="tog"><Interruptor activo={d.activo} etiqueta="Jugador activo" onCambio={v => setD({ ...d, activo: v })} /> Activo</span>
            <p className="hint" style={{ margin: 0 }}>Los equipos se manejan con los botones de la tabla, con la regla de zonas aplicada.</p>
          </>
        ) : (
          <Campo etiqueta="Equipo (en el torneo elegido arriba)">
            <select value={equipoId ?? ''} onChange={e => setEquipoId(e.target.value ? Number(e.target.value) : null)}>
              <option value="">— sin equipo por ahora —</option>
              {equiposDelTorneo.map(e => <option key={e.id} value={e.id}>{e.nombre}{e.zona !== '-' ? ` · zona ${e.zona}` : ''}</option>)}
            </select>
          </Campo>
        )}
      </div>
    </Modal>
  )
}

function SumarAEquipo({ jugador, ocupados, opciones, onCerrar, onSumar, sumando }: {
  jugador: JugadorAdmin; ocupados: string[]; opciones: { id: number; nombre: string; zona: string }[]
  onCerrar: () => void; onSumar: (equipoId: number) => void; sumando: boolean
}) {
  const [equipoId, setEquipoId] = useState(opciones[0]?.id)
  return (
    <Modal abierto titulo="Sumar a otro equipo" onCerrar={onCerrar}
      pie={<><Boton onClick={onCerrar} disabled={sumando}>Cancelar</Boton><Boton variante="pri" disabled={!equipoId} cargando={sumando} trabajando="Sumando…" onClick={() => equipoId && onSumar(equipoId)}>Sumar</Boton></>}>
      <p className="hint">
        {jugador.nombre}{ocupados.length ? ` ya juega en ${ocupados.join(', ')}.` : ' todavía no tiene equipo en este torneo.'} Solo aparecen equipos de zonas donde no esté.
      </p>
      <Campo etiqueta="Equipo">
        <select value={equipoId} onChange={e => setEquipoId(Number(e.target.value))}>
          {opciones.map(o => <option key={o.id} value={o.id}>{o.nombre}{o.zona !== '-' ? ` · zona ${o.zona}` : ''}</option>)}
        </select>
      </Campo>
    </Modal>
  )
}
