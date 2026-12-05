'use client'

import { useRouter } from 'next/navigation'
import { useMemo, useState, useTransition } from 'react'
import type { PantallaTorneos, TorneoAdmin } from '@/lib/admin/datos'
import type { Resultado } from '@/lib/admin/servidor'
import { Encabezado } from '@/components/admin/shell'
import { Boton, Campo, Escudo, Interruptor, Modal, Pill, Tarjeta, Vacio, useAvisos } from '@/components/admin/ui'
import {
  armarCopas, cambiarBanderaTorneo, cambiarZonaInscripcion, crearEquipoEInscribir, crearTorneo,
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
  const { toast } = useAvisos()
  const router = useRouter()
  const [, startTransition] = useTransition()

  const grupos = useMemo(() => [...new Set(torneos.map(t => t.grupo))], [torneos])

  function correr(accion: () => Promise<Resultado<unknown>>, ok: string, alTerminar?: () => void) {
    if (props.soloLectura) return toast('Vista previa: no se guarda nada')
    startTransition(async () => {
      const r = await accion()
      if (!r.ok) return toast(r.error, 'mal')
      toast(ok)
      alTerminar?.()
      router.refresh()
    })
  }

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
                        <Interruptor activo={t.activo} etiqueta={`${t.nombre}: se está jugando`}
                          onCambio={v => correr(() => cambiarBanderaTorneo(t.id, 'activo', v), v ? `${t.nombre}: se está jugando` : `${t.nombre}: ya no está activo`)} />
                        Se está jugando
                      </span>
                      <span className="tog">
                        <Interruptor activo={t.visible} etiqueta={`${t.nombre}: visible en el sitio`}
                          onCambio={v => correr(() => cambiarBanderaTorneo(t.id, 'visible', v), v ? `${t.nombre} se ve en el sitio` : `${t.nombre} oculto del sitio`)} />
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
        <FormTorneo torneo={dialogo.torneo} torneos={torneos} onCerrar={() => setDialogo(null)}
          onGuardar={d => correr(
            () => (dialogo.torneo ? editarTorneo(dialogo.torneo.id, d) : crearTorneo(d)),
            dialogo.torneo ? 'Torneo actualizado' : `${d.nombre} creado`,
            () => setDialogo(null)
          )} />
      )}
      {dialogo?.tipo === 'inscripciones' && <Inscripciones {...props} torneo={dialogo.torneo} correr={correr} onCerrar={() => setDialogo(null)} />}
      {dialogo?.tipo === 'copas' && <ArmarCopas {...props} torneo={dialogo.torneo} correr={correr} onCerrar={() => setDialogo(null)} />}
      {dialogo?.tipo === 'palmares' && <Palmares {...props} torneo={dialogo.torneo} correr={correr} onCerrar={() => setDialogo(null)} />}
      {dialogo?.tipo === 'fixture' && <EditorFixture {...props} torneo={dialogo.torneo} onCerrar={() => setDialogo(null)} />}
    </>
  )
}

type Correr = (accion: () => Promise<Resultado<unknown>>, ok: string, alTerminar?: () => void) => void

// --- Formulario de torneo -------------------------------------------------------------

function FormTorneo({ torneo, torneos, onCerrar, onGuardar }: {
  torneo?: TorneoAdmin; torneos: TorneoAdmin[]; onCerrar: () => void; onGuardar: (d: DatosTorneo) => void
}) {
  const grupos = [...new Set(torneos.map(t => t.grupo))]
  const anio = new Date().getFullYear()
  const [d, setD] = useState<DatosTorneo>(() => torneo ? {
    nombre: torneo.nombre, temporada: torneo.temporada, grupo: torneo.grupo, tipo: torneo.tipo === 'eliminacion' ? 'eliminacion' : 'liga',
    orden: torneo.orden, hereda_de: torneo.hereda_de, pts_g20: torneo.pts_g20, pts_g21: torneo.pts_g21, pts_p12: torneo.pts_p12,
    pts_p02: torneo.pts_p02, activo: torneo.activo, visible: torneo.visible,
  } : {
    nombre: '', temporada: anio + 1, grupo: grupos[0] ?? '', tipo: 'liga', orden: 1, hereda_de: null,
    pts_g20: 6, pts_g21: 4, pts_p12: 2, pts_p02: 1, activo: false, visible: false,
  })
  const [grupoNuevo, setGrupoNuevo] = useState(grupos.length === 0)
  const set = <K extends keyof DatosTorneo>(k: K, v: DatosTorneo[K]) => setD(prev => ({ ...prev, [k]: v }))
  const hermanos = torneos.filter(t => t.grupo === d.grupo && t.id !== torneo?.id)
  const num = (v: string) => (v === '' ? 0 : Number(v))

  return (
    <Modal abierto titulo={torneo ? `Editar ${torneo.nombre}` : 'Nuevo torneo'} onCerrar={onCerrar}
      pie={<><Boton onClick={onCerrar}>Cancelar</Boton><Boton variante="pri" onClick={() => onGuardar(d)}>{torneo ? 'Guardar' : 'Crear'}</Boton></>}>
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
      </div>
    </Modal>
  )
}

// --- Inscripciones -------------------------------------------------------------------

function Inscripciones({ torneo, equipos, inscripciones, correr, onCerrar }: PantallaTorneos & { torneo: TorneoAdmin; correr: Correr; onCerrar: () => void }) {
  const delTorneo = inscripciones.filter(i => i.torneo_id === torneo.id)
  const zonas = [...new Set(delTorneo.map(i => i.zona))]
  const disponibles = equipos.filter(e => e.activo && !delTorneo.some(i => i.equipo_id === e.id))
  const [equipoId, setEquipoId] = useState<number | ''>('')
  const [zona, setZona] = useState(zonas[0] ?? '-')
  const [nuevo, setNuevo] = useState({ nombre: '', color: '#2F6F8F' })
  const eq = (id: number) => equipos.find(e => e.id === id)

  return (
    <Modal abierto ancho titulo={`Equipos de ${torneo.nombre}`} onCerrar={onCerrar} pie={<Boton onClick={onCerrar}>Listo</Boton>}>
      <p className="hint">La zona es texto libre: “1” y “2” en la liga, “-” si el torneo no tiene zonas (el Verano).</p>
      <datalist id="zonas-torneo">{['-', '1', '2', ...zonas].filter((z, i, a) => a.indexOf(z) === i).map(z => <option key={z} value={z} />)}</datalist>
      {delTorneo.length === 0 ? <Vacio>Todavía no hay equipos inscriptos.</Vacio> : (
        <div className="scroller"><table>
          <thead><tr><th>Equipo</th><th>Zona</th><th /></tr></thead>
          <tbody>
            {delTorneo.map(i => (
              <tr key={i.id}>
                <td><span style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Escudo nombre={eq(i.equipo_id)?.nombre ?? '?'} color={eq(i.equipo_id)?.color} logo={eq(i.equipo_id)?.logo} tamano="sm" /><b>{eq(i.equipo_id)?.nombre}</b></span></td>
                <td style={{ width: 120 }}>
                  <input className="ctrl" list="zonas-torneo" defaultValue={i.zona} aria-label="Zona"
                    onBlur={e => { if (e.target.value !== i.zona) correr(() => cambiarZonaInscripcion(i.id, e.target.value), 'Zona cambiada') }} />
                </td>
                <td className="num"><Boton chico variante="danger" onClick={() => correr(() => quitarInscripcion(i.id), 'Equipo quitado del torneo')}>Quitar</Boton></td>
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
        <Boton className="fijo" variante="pri" disabled={equipoId === ''}
          onClick={() => equipoId !== '' && correr(() => inscribirEquipo(torneo.id, equipoId, zona), 'Equipo sumado', () => setEquipoId(''))}>Sumar</Boton>
      </div>
      <div className="grupo" style={{ marginTop: 16 }}>O crear uno nuevo</div>
      <div className="row">
        <Campo etiqueta="Nombre" style={{ flex: '2 1 200px' }}><input value={nuevo.nombre} onChange={e => setNuevo({ ...nuevo, nombre: e.target.value })} /></Campo>
        <Campo etiqueta="Color" style={{ flex: '0 1 80px' }}><input type="color" value={nuevo.color} onChange={e => setNuevo({ ...nuevo, color: e.target.value })} /></Campo>
        <Campo etiqueta="Zona" style={{ flex: '0 1 110px' }}><input list="zonas-torneo" value={zona} onChange={e => setZona(e.target.value)} /></Campo>
        <Boton className="fijo" disabled={!nuevo.nombre.trim()}
          onClick={() => correr(() => crearEquipoEInscribir(torneo.id, nuevo.nombre, nuevo.color, zona), `${nuevo.nombre} creado y sumado`, () => setNuevo({ nombre: '', color: '#2F6F8F' }))}>Crear y sumar</Boton>
      </div>
      <p className="hint" style={{ marginTop: 8 }}>El escudo se sube después, en Equipos.</p>
    </Modal>
  )
}

// --- Armar copas desde una clasificación ------------------------------------------------

function ArmarCopas({ torneo, torneos, posiciones, equipos, correr, onCerrar }: PantallaTorneos & { torneo: TorneoAdmin; correr: Correr; onCerrar: () => void }) {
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
        <Boton onClick={onCerrar}>Cancelar</Boton>
        <Boton variante="pri" disabled={oro === '' || plata === '' || tabla.length === 0}
          onClick={() => oro !== '' && plata !== '' && correr(() => armarCopas(torneo.id, n, oro, plata), 'Copas armadas: equipos y planteles copiados', onCerrar)}>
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

function Palmares({ torneo, palmares, inscripciones, equipos, correr, onCerrar }: PantallaTorneos & { torneo: TorneoAdmin; correr: Correr; onCerrar: () => void }) {
  const inscriptos = inscripciones.filter(i => i.torneo_id === torneo.id).map(i => equipos.find(e => e.id === i.equipo_id)).filter(Boolean) as PantallaTorneos['equipos']
  const lista = inscriptos.length ? inscriptos : equipos
  const actual = (puesto: number) => palmares.find(p => p.torneo_id === torneo.id && p.puesto === puesto)?.equipo_id ?? null
  const [podio, setPodio] = useState<(number | null)[]>([actual(1), actual(2), actual(3)])

  return (
    <Modal abierto titulo={`Campeones de ${torneo.nombre}`} onCerrar={onCerrar}
      pie={<><Boton onClick={onCerrar}>Cancelar</Boton><Boton variante="pri"
        onClick={() => correr(() => guardarPalmares(torneo.id, podio.map((equipoId, i) => ({ puesto: i + 1, equipoId }))), 'Palmarés guardado', onCerrar)}>Guardar</Boton></>}>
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
