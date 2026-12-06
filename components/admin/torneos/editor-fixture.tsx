'use client'

import { useMemo, useState } from 'react'
import type { PantallaTorneos, TorneoAdmin } from '@/lib/admin/datos'
import {
  copaCruzada, horariosPorDefecto, ligaPorZonas, ligaTodosContraTodos, primeraRondaPlayoff,
  type FechaGenerada,
} from '@/lib/fixture/generar'
import { Boton, Campo, Modal, Pill, Vacio, useAccion, useAvisos } from '@/components/admin/ui'
import { fechasSugeridas, guardarFixture } from '@/app/admin/(panel)/torneos/acciones'
import { calcularJornadas, fechaCortaConDia, fechasDeFilas } from '@/lib/horarios/esquema'

interface PartidoEd { key: string; id?: number; local: number; visitante: number | null; horario: string; tieneResultado: boolean }
interface FechaEd { key: string; id?: number; numero: number; fase: string; dia: string; partidos: PartidoEd[] }
type Tipo = 'liga' | 'copa' | 'playoff'

let contador = 0
const nuevaClave = () => `n${++contador}`

export function EditorFixture({ torneo, torneos, fechas, partidos, inscripciones, equipos, posiciones, horarios, soloLectura, onCerrar }:
  PantallaTorneos & { torneo: TorneoAdmin; soloLectura?: boolean; onCerrar: () => void }) {
  const { toast } = useAvisos()
  const { correr, pendiente } = useAccion(soloLectura)

  const inscriptos = inscripciones.filter(i => i.torneo_id === torneo.id)
  const zonas = [...new Set(inscriptos.map(i => i.zona))]
  const nombre = (id: number | null) => (id === null ? '' : equipos.find(e => e.id === id)?.nombre ?? `#${id}`)
  const opcionesEquipos = inscriptos.map(i => i.equipo_id).sort((a, b) => nombre(a).localeCompare(nombre(b)))

  // Fixture actual del torneo
  const actuales: FechaEd[] = useMemo(() => fechas
    .filter(f => f.torneo_id === torneo.id)
    .map(f => ({
      key: `f${f.id}`, id: f.id, numero: f.numero, fase: f.fase ?? 'regular', dia: f.dia ?? '',
      partidos: partidos.filter(p => p.fecha_id === f.id).map(p => ({
        key: `p${p.id}`, id: p.id, local: p.local_id, visitante: p.visitante_id,
        horario: p.horario ? p.horario.slice(0, 5) : '', tieneResultado: p.sets_local !== null,
      })),
    })), [fechas, partidos, torneo.id])

  const tipoSugerido: Tipo = torneo.hereda_de !== null
    ? (actuales.some(f => f.fase === 'regular') ? 'playoff' : 'copa')
    : 'liga'

  const [modo, setModo] = useState<'editar' | 'generar'>(actuales.length ? 'editar' : 'generar')
  const [tipo, setTipo] = useState<Tipo>(tipoSugerido)
  const [desde, setDesde] = useState(() => numeroDeArranque(tipoSugerido))
  const [horaInicio, setHoraInicio] = useState('14:00')
  const [faseNuevas, setFaseNuevas] = useState<'regular' | 'playoff'>(tipoSugerido === 'playoff' ? 'playoff' : 'regular')
  const [editadas, setEditadas] = useState<FechaEd[]>(actuales)
  const [quitados, setQuitados] = useState<number[]>([])
  const [generadas, setGeneradas] = useState<FechaEd[] | null>(null)
  const [confirmacion, setConfirmacion] = useState('')

  function numeroDeArranque(t: Tipo): number {
    const delTorneo = fechas.filter(f => f.torneo_id === torneo.id)
    if (t === 'playoff') {
      const playoff = delTorneo.filter(f => f.fase === 'playoff')
      if (playoff.length) return Math.min(...playoff.map(f => f.numero))
      return Math.max(0, ...delTorneo.map(f => f.numero)) + 1
    }
    const regulares = delTorneo.filter(f => f.fase !== 'playoff')
    if (regulares.length) return Math.min(...regulares.map(f => f.numero))
    // Sigue la numeración del grupo: después de las fases anteriores
    const anteriores = torneos.filter(t2 => t2.grupo === torneo.grupo && t2.orden < torneo.orden).map(t2 => t2.id)
    return Math.max(0, ...fechas.filter(f => anteriores.includes(f.torneo_id)).map(f => f.numero)) + 1
  }

  const faseGenerada = tipo === 'playoff' ? 'playoff' : 'regular'
  const existentesDeLaFase = actuales.filter(f => (f.fase === 'playoff') === (faseGenerada === 'playoff'))
  const conResultado = existentesDeLaFase.flatMap(f => f.partidos).filter(p => p.tieneResultado).length

  const [calculando, setCalculando] = useState(false)

  // Días de juego para las fechas nuevas: los sugiere la base según los
  // horarios del torneo (fechas_sugeridas). Sin horarios cargados quedan vacíos.
  async function diasSugeridos(cuantas: number): Promise<string[]> {
    const hoy = new Date().toISOString().slice(0, 10)
    const locales = () => calcularJornadas(horarios.filter(h => h.torneo_id === torneo.id), hoy, cuantas).map(j => j.dia)
    if (soloLectura) return locales()
    const r = await fechasSugeridas(torneo.id, cuantas, hoy).catch(() => null)
    if (r?.ok) return fechasDeFilas(r.data)
    return locales()
  }

  async function generar() {
    let base: FechaGenerada[] = []
    const ids = inscriptos.map(i => i.equipo_id)
    if (ids.length < 2) return toast('Inscribí al menos dos equipos en el torneo (botón Equipos).', 'mal')
    if (!/^\d{1,2}:\d{2}$/.test(horaInicio)) return toast('La hora de arranque tiene que ser como 14:00.', 'mal')

    if (tipo === 'liga') {
      const conZonas = zonas.filter(z => z !== '-')
      base = conZonas.length > 1
        ? ligaPorZonas(Object.fromEntries(zonas.map(z => [z, inscriptos.filter(i => i.zona === z).map(i => i.equipo_id)])))
        : ligaTodosContraTodos(ids)
    } else if (tipo === 'copa') {
      // La zona de cada equipo es la que tenía en el torneo del que hereda (la
      // clasificación): en la copa todos están en "-"
      const zonaDe = (equipoId: number) => {
        if (torneo.hereda_de !== null) {
          const z = inscripciones.find(i => i.torneo_id === torneo.hereda_de && i.equipo_id === equipoId)?.zona
          if (z && z !== '-') return z
        }
        return inscriptos.find(i => i.equipo_id === equipoId)?.zona ?? '-'
      }
      const zonasCopa = [...new Set(ids.map(zonaDe))]
      if (zonasCopa.length !== 2) {
        return toast(`La copa cruza dos zonas y entre estos equipos hay ${zonasCopa.length}. Revisá que el torneo arrastre los puntos de la clasificación.`, 'mal')
      }
      base = copaCruzada(ids.filter(id => zonaDe(id) === zonasCopa[0]), ids.filter(id => zonaDe(id) === zonasCopa[1]))
    } else {
      const siembra = posiciones.filter(p => p.torneo_id === torneo.id).sort((a, b) => a.posicion - b.posicion).map(p => p.equipo_id)
      if (siembra.length < 2) return toast('El torneo todavía no tiene tabla para sembrar el playoff.', 'mal')
      base = [{ indice: 1, partidos: primeraRondaPlayoff(siembra) }]
    }

    setCalculando(true)
    const dias = await diasSugeridos(base.length)
    setCalculando(false)
    setGeneradas(base.map((f, i) => {
      const horas = horariosPorDefecto(f.partidos.filter(p => p.visitante !== null).length, horaInicio)
      let h = 0
      return {
        key: nuevaClave(), numero: desde + f.indice - 1, fase: faseGenerada, dia: dias[i] ?? '',
        partidos: f.partidos.map(p => ({
          key: nuevaClave(), local: p.local, visitante: p.visitante,
          horario: p.visitante === null ? '' : horas[h++], tieneResultado: false,
        })),
      }
    }))
    setConfirmacion('')
  }

  // --- edición sobre la lista que se esté mirando ---
  const lista = modo === 'generar' ? generadas ?? [] : editadas
  const setLista = (fn: (l: FechaEd[]) => FechaEd[]) => (modo === 'generar' ? setGeneradas(l => fn(l ?? [])) : setEditadas(fn))

  const cambiarPartido = (fk: string, pk: string, cambio: Partial<PartidoEd>) =>
    setLista(l => l.map(f => (f.key !== fk ? f : { ...f, partidos: f.partidos.map(p => (p.key === pk ? { ...p, ...cambio } : p)) })))

  function moverPartido(desdeKey: string, pk: string, haciaKey: string) {
    setLista(l => {
      const p = l.find(f => f.key === desdeKey)?.partidos.find(x => x.key === pk)
      if (!p) return l
      return l.map(f => (f.key === desdeKey ? { ...f, partidos: f.partidos.filter(x => x.key !== pk) }
        : f.key === haciaKey ? { ...f, partidos: [...f.partidos, p] } : f))
    })
  }

  function quitarPartido(fk: string, p: PartidoEd) {
    if (p.tieneResultado) return toast('Ese partido ya tiene resultado: borralo primero en Carga de fecha.', 'mal')
    if (p.id !== undefined) setQuitados(q => [...q, p.id!])
    setLista(l => l.map(f => (f.key === fk ? { ...f, partidos: f.partidos.filter(x => x.key !== p.key) } : f)))
  }

  function agregarPartido(fk: string) {
    const [a, b] = opcionesEquipos
    if (a === undefined) return toast('Inscribí equipos en el torneo primero.', 'mal')
    setLista(l => l.map(f => (f.key === fk ? { ...f, partidos: [...f.partidos, { key: nuevaClave(), local: a, visitante: b ?? null, horario: '', tieneResultado: false }] } : f)))
  }

  function agregarFecha() {
    const numero = Math.max(desde - 1, ...lista.map(f => f.numero)) + 1
    setLista(l => [...l, { key: nuevaClave(), numero, fase: modo === 'generar' ? faseGenerada : faseNuevas, dia: '', partidos: [] }])
  }

  function quitarFecha(f: FechaEd) {
    if (f.partidos.some(p => p.tieneResultado)) return toast('Esa fecha tiene partidos con resultado.', 'mal')
    if (f.partidos.length) return toast('Primero mové o quitá los partidos de esa fecha.', 'mal')
    if (f.id !== undefined) return toast('Una fecha ya guardada se borra regenerando el fixture.', 'mal')
    setLista(l => l.filter(x => x.key !== f.key))
  }

  const reemplaza = modo === 'generar' && existentesDeLaFase.length > 0
  const confirmado = !reemplaza || confirmacion.trim().toLowerCase() === torneo.nombre.trim().toLowerCase()

  function guardar() {
    if (!confirmado) return toast('Escribí el nombre del torneo para confirmar.', 'mal')
    const fase = modo === 'generar' ? faseGenerada : faseNuevas
    // Al editar, cada fecha conserva su fase: se guardan por separado
    const grupos = modo === 'generar' ? [{ fase, fechas: lista }] : (['regular', 'playoff'] as const).map(f => ({
      fase: f, fechas: lista.filter(x => (x.id !== undefined ? (x.fase === 'playoff') === (f === 'playoff') : f === faseNuevas)),
    })).filter(g => g.fechas.length)

    correr('guardar', async () => {
      let total = 0
      for (const [i, g] of grupos.entries()) {
        const r = await guardarFixture({
          torneoId: torneo.id,
          fase: g.fase as 'regular' | 'playoff',
          reemplazar: reemplaza,
          partidosQuitados: i === 0 ? quitados : [],
          fechas: g.fechas.map(f => ({
            id: f.id, numero: f.numero, dia: f.dia || null,
            partidos: f.partidos.map(p => ({ id: p.id, local: p.local, visitante: p.visitante, horario: p.horario || null })),
          })),
        })
        if (!r.ok) return r
        total += r.data.partidos
      }
      return { ok: true as const, data: total }
    }, { ok: `Fixture guardado: ${lista.length} fechas`, alTerminar: onCerrar })
  }

  return (
    <Modal abierto ancho titulo={`Fixture · ${torneo.nombre}`} onCerrar={onCerrar}
      pie={<>
        <Boton onClick={onCerrar} disabled={pendiente}>Cancelar</Boton>
        <Boton variante="pri" onClick={guardar} cargando={pendiente} trabajando="Guardando fixture…" disabled={(modo === 'generar' && !generadas) || !confirmado}>Guardar fixture</Boton>
      </>}>
      <div className="row" style={{ marginBottom: 12 }}>
        <Boton className="fijo" variante={modo === 'editar' ? 'pri' : 'normal'} chico disabled={!actuales.length} onClick={() => setModo('editar')}>Editar el actual ({actuales.length} fechas)</Boton>
        <Boton className="fijo" variante={modo === 'generar' ? 'pri' : 'normal'} chico onClick={() => setModo('generar')}>Generar uno nuevo</Boton>
      </div>

      {modo === 'generar' && (
        <>
          <p className="hint">
            Con cantidad impar, el generador deja un equipo libre por fecha y el libre rota parejo. Antes de guardar podés mover partidos, cambiar horarios o invertir la localía.
          </p>
          <div className="row">
            <Campo etiqueta="Qué generar" style={{ flex: '2 1 240px' }}>
              <select value={tipo} onChange={e => { const t = e.target.value as Tipo; setTipo(t); setDesde(numeroDeArranque(t)); setGeneradas(null) }}>
                <option value="liga">Liga: todos contra todos{zonas.filter(z => z !== '-').length > 1 ? ' (dentro de cada zona)' : ''}</option>
                <option value="copa">Copa: solo cruces contra la otra zona</option>
                <option value="playoff">Playoff: primera ronda (1° contra el último)</option>
              </select>
            </Campo>
            <Campo etiqueta="Primera fecha N°" style={{ flex: '0 1 120px' }}><input type="number" min={1} inputMode="numeric" value={desde} onChange={e => setDesde(Number(e.target.value) || 1)} /></Campo>
            <Campo etiqueta="Arranca a las" style={{ flex: '0 1 110px' }}><input inputMode="numeric" placeholder="14:00" maxLength={5} value={horaInicio} onChange={e => setHoraInicio(e.target.value)} /></Campo>
            <Boton className="fijo" onClick={generar} cargando={calculando} trabajando="Calculando días…">Ver cómo queda</Boton>
          </div>
          <p className="hint" style={{ marginTop: 8 }}>
            {inscriptos.length} equipos inscriptos{zonas.length ? ` · zonas: ${zonas.join(', ')}` : ''}.
            {tipo === 'playoff' && ' La siembra es la posición en la tabla del torneo. Las rondas siguientes se agregan acá mismo cuando se conozcan los ganadores (Editar el actual → Agregar fecha).'}
          </p>
          {reemplaza && generadas && (
            <div className="warnbox">
              Este torneo ya tiene {existentesDeLaFase.length} fechas de {faseGenerada === 'playoff' ? 'playoff' : 'fase regular'}
              {conResultado ? `, con ${conResultado} resultados cargados que se van a perder` : ''}. Guardar las reemplaza.
              <label className="fld" style={{ marginTop: 8, color: 'var(--ink)' }}>
                Para confirmar, escribí el nombre del torneo: <b>{torneo.nombre}</b>
                <input value={confirmacion} onChange={e => setConfirmacion(e.target.value)} autoComplete="off" />
              </label>
            </div>
          )}
        </>
      )}

      {modo === 'editar' && (
        <div className="row" style={{ marginBottom: 8 }}>
          <p className="hint" style={{ margin: 0, flex: '3 1 300px' }}>Cambiá horarios, invertí la localía (⇄), mové partidos de fecha o agregá los de la próxima ronda. Un partido con resultado no se puede quitar.</p>
          <Campo etiqueta="Las fechas nuevas son de" style={{ flex: '0 1 180px' }}>
            <select value={faseNuevas} onChange={e => setFaseNuevas(e.target.value as 'regular' | 'playoff')}><option value="regular">Fase regular</option><option value="playoff">Playoff</option></select>
          </Campo>
        </div>
      )}

      {(modo === 'editar' || generadas) && (
        <div style={{ marginTop: 10 }}>
          {lista.length === 0 && <Vacio>No hay fechas todavía.</Vacio>}
          {[...lista].sort((a, b) => a.numero - b.numero).map(f => (
            <div key={f.key} style={{ border: '1px solid var(--line)', borderRadius: 10, padding: 10, marginBottom: 10 }}>
              <div className="row" style={{ alignItems: 'center' }}>
                <label className="fld fijo" style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <b style={{ fontFamily: 'var(--f-head)', fontSize: 16, color: 'var(--ink)', letterSpacing: 1 }}>FECHA</b>
                  <input type="number" min={1} inputMode="numeric" value={f.numero} style={{ width: 80 }} aria-label="Número de fecha"
                    onChange={e => setLista(l => l.map(x => (x.key === f.key ? { ...x, numero: Number(e.target.value) || 1 } : x)))} />
                </label>
                <label className="fld fijo" style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  Día
                  <input type="date" value={f.dia} style={{ width: 150 }} aria-label={`Día de la fecha ${f.numero}`}
                    onChange={e => setLista(l => l.map(x => (x.key === f.key ? { ...x, dia: e.target.value } : x)))} />
                </label>
                {f.dia && <span className="muted fijo" style={{ fontSize: 12.5 }}>{fechaCortaConDia(f.dia)}</span>}
                {f.fase === 'playoff' && <Pill tipo="warnp" >PLAYOFF</Pill>}
                <span style={{ flex: 1 }} />
                <Boton chico className="fijo" onClick={() => agregarPartido(f.key)}>+ Partido</Boton>
                <Boton chico className="fijo" variante="danger" onClick={() => quitarFecha(f)}>Quitar fecha</Boton>
              </div>
              {f.partidos.length === 0 && <p className="hint" style={{ margin: '8px 0 0' }}>Sin partidos.</p>}
              {f.partidos.map(p => (
                <div key={p.key} className="row" style={{ marginTop: 8, alignItems: 'center', gap: 6 }}>
                  <input className="ctrl fijo" inputMode="numeric" placeholder="14:00" maxLength={5} style={{ width: 78 }} aria-label="Horario" value={p.horario} disabled={p.visitante === null}
                    onChange={e => cambiarPartido(f.key, p.key, { horario: e.target.value })} />
                  <select className="ctrl" aria-label="Local" value={p.local} disabled={p.tieneResultado}
                    onChange={e => cambiarPartido(f.key, p.key, { local: Number(e.target.value) })}>
                    {opcionesEquipos.map(id => <option key={id} value={id}>{nombre(id)}</option>)}
                  </select>
                  <Boton chico className="fijo" title="Invertir local y visitante" aria-label="Invertir local y visitante" disabled={p.visitante === null || p.tieneResultado}
                    onClick={() => cambiarPartido(f.key, p.key, { local: p.visitante!, visitante: p.local })}>⇄</Boton>
                  <select className="ctrl" aria-label="Visitante" value={p.visitante ?? ''} disabled={p.tieneResultado}
                    onChange={e => cambiarPartido(f.key, p.key, { visitante: e.target.value ? Number(e.target.value) : null })}>
                    <option value="">— queda libre —</option>
                    {opcionesEquipos.map(id => <option key={id} value={id}>{nombre(id)}</option>)}
                  </select>
                  <select className="ctrl fijo" style={{ width: 130 }} aria-label="Mover a la fecha" value={f.key}
                    onChange={e => moverPartido(f.key, p.key, e.target.value)}>
                    {lista.map(x => <option key={x.key} value={x.key}>Fecha {x.numero}</option>)}
                  </select>
                  {p.tieneResultado ? <Pill tipo="on" title="Tiene resultado cargado">JUGADO</Pill>
                    : <Boton chico className="fijo" variante="danger" aria-label="Quitar partido" onClick={() => quitarPartido(f.key, p)}>×</Boton>}
                </div>
              ))}
            </div>
          ))}
          <Boton chico onClick={agregarFecha}>+ Agregar fecha</Boton>
        </div>
      )}
    </Modal>
  )
}
