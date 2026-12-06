'use client'

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import type { CargaFecha, JugadorOpcion, PartidoAdmin } from '@/lib/admin/datos'
import { opcionesDeSets, validarMarcador } from '@/lib/admin/marcador'
import { Boton, Escudo, Pill, Spinner, Tarjeta, Vacio, enVideo, useAccion, useAvisos } from '@/components/admin/ui'
import { Encabezado } from '@/components/admin/shell'
import { cambiarEstadoFecha, guardarResultado, guardarVideoFecha } from '@/app/admin/(panel)/fecha/acciones'
import type { Resultado } from '@/lib/admin/servidor'

// La pantalla que más se usa: de pie en la cancha, un domingo a la noche, con
// el celular en una mano. Cada partido se guarda solo al completar el marcador.

interface Props extends CargaFecha {
  // Vista previa local: muestra todo pero no guarda nada (ver NOTAS)
  soloLectura?: boolean
  rutaBase?: string
}

export function CargaFechaPantalla(props: Props) {
  const { torneos, torneo, fechas, fecha, rutaBase = '/admin/fecha' } = props
  const router = useRouter()
  // Cambiar de torneo o de fecha trae la pantalla nueva del servidor: mientras
  // llega, "Cargando…" junto al desplegable
  const [cambiando, startTransition] = useTransition()

  const ir = (torneoId: number, numero?: number) =>
    startTransition(() => router.push(`${rutaBase}?torneo=${torneoId}${numero !== undefined ? `&fecha=${numero}` : ''}`))

  return (
    <>
      <Encabezado titulo="Carga de fecha">
        {cambiando && <span className="hint" style={{ margin: 0, display: 'inline-flex', gap: 6, alignItems: 'center' }} role="status"><Spinner />Cargando…</span>}
        {torneos.length > 0 && (
          <select
            className="ctrl" aria-label="Torneo" style={{ maxWidth: 240, minHeight: 38 }}
            value={torneo?.id ?? ''} onChange={e => ir(Number(e.target.value))}
          >
            {torneos.map(t => <option key={t.id} value={t.id}>{t.nombre}{t.activo ? '' : ' (no activo)'}</option>)}
          </select>
        )}
      </Encabezado>
      <div className="wrap">
        {!torneo && <Tarjeta titulo="Sin torneos"><Vacio>Todavía no hay torneos. Crealo en <a href="/admin/torneos">Torneos</a>.</Vacio></Tarjeta>}
        {torneo && !fecha && (
          <Tarjeta titulo={torneo.nombre}>
            <Vacio>Este torneo todavía no tiene fechas. Armá el fixture en <a href="/admin/torneos">Torneos</a>.</Vacio>
          </Tarjeta>
        )}
        {torneo && fecha && (
          // key: al cambiar de fecha se arranca de cero con los datos nuevos
          <Fecha key={fecha.id} {...props} alCambiarFecha={n => ir(torneo.id, n)} fechas={fechas} />
        )}
        {torneo && props.tabla.length > 0 && <TablaFecha tabla={props.tabla} />}
      </div>
    </>
  )
}

function Fecha({ fecha, fechas, partidos, equipos, plantel, extras, soloLectura, alCambiarFecha }: Props & { alCambiarFecha: (n: number) => void }) {
  const f = fecha!
  const cerrada = f.estado === 'cerrada'
  const { confirmar } = useAvisos()
  const { correr, ocupado } = useAccion(soloLectura)
  const [video, setVideo] = useState(partidos.find(p => p.link_video)?.link_video ?? '')

  const faltan = f.total - f.cargados

  async function alternarCierre() {
    if (!cerrada) {
      const ok = await confirmar({
        titulo: `Cerrar la fecha ${f.numero}`,
        mensaje: 'La fecha queda cerrada y los resultados firmes. Se puede reabrir cuando quieras.',
        aviso: faltan > 0 ? `Faltan ${faltan} partido${faltan > 1 ? 's' : ''} sin resultado. Si cerrás ahora, quedan sin contar en la tabla.` : undefined,
        confirmar: 'Cerrar fecha',
      })
      if (!ok) return
    }
    correr('cierre', () => cambiarEstadoFecha(f.id, !cerrada), { ok: cerrada ? `Fecha ${f.numero} reabierta` : `Fecha ${f.numero} cerrada` })
  }

  function guardarVideo() {
    correr('video', () => guardarVideoFecha(f.id, video), { ok: video.trim() ? 'Video de la fecha guardado' : 'Video quitado' })
  }

  return (
    <Tarjeta
      titulo={`Fecha ${f.numero}${f.fase === 'playoff' ? ' · Playoff' : ''}`}
      extra={<>
        <Pill tipo={cerrada ? 'off' : f.cargados === f.total ? 'on' : 'warnp'}>
          {cerrada ? 'CERRADA' : `${f.cargados} de ${f.total}`}
        </Pill>
        <select className="ctrl" aria-label="Fecha" style={{ width: 'auto', minHeight: 38 }} value={f.numero} onChange={e => alCambiarFecha(Number(e.target.value))}>
          {fechas.map(x => (
            <option key={x.id} value={x.numero}>
              Fecha {x.numero}{x.fase === 'playoff' ? ' (playoff)' : ''}{x.estado === 'cerrada' ? ' ✓' : x.cargados < x.total ? ` · faltan ${x.total - x.cargados}` : ''}
            </option>
          ))}
        </select>
      </>}
    >
      <p className="hint">
        {cerrada
          ? 'Esta fecha está cerrada. Para corregir un resultado tocá “Corregir” en ese partido.'
          : 'Cada partido se guarda solo cuando completás los sets. El MVP sale del plantel de los dos equipos que jugaron.'}
      </p>

      {partidos.length === 0 && <Vacio>Esta fecha no tiene partidos cargados.</Vacio>}
      <div>
        {partidos.map(p => (
          <FilaPartido
            key={p.id} partido={p} fase={f.fase ?? 'regular'} cerrada={cerrada}
            equipos={equipos} plantel={plantel} extras={extras} soloLectura={soloLectura}
          />
        ))}
      </div>

      <div className="row" style={{ marginTop: 16 }}>
        <label className="fld" style={{ flex: '3 1 260px' }}>
          Video de la fecha (opcional)
          <input type="url" inputMode="url" placeholder="https://www.youtube.com/live/…" value={video} onChange={e => setVideo(e.target.value)} />
        </label>
        <Boton className="fijo" onClick={guardarVideo} cargando={ocupado('video')}>Guardar video</Boton>
      </div>

      <div className="row" style={{ marginTop: 16 }}>
        <Boton variante={cerrada ? 'normal' : 'pri'} grande className="fijo" onClick={alternarCierre} cargando={ocupado('cierre')} trabajando={cerrada ? 'Reabriendo…' : 'Cerrando…'}>
          {cerrada ? 'Reabrir fecha' : 'Cerrar fecha'}
        </Boton>
      </div>
    </Tarjeta>
  )
}

type EstadoGuardado = { tipo: 'nada' } | { tipo: 'guardando' } | { tipo: 'ok'; texto: string } | { tipo: 'mal'; texto: string }

function FilaPartido({ partido, fase, cerrada, equipos, plantel, extras, soloLectura }: {
  partido: PartidoAdmin
  fase: string
  cerrada: boolean
  equipos: CargaFecha['equipos']
  plantel: CargaFecha['plantel']
  extras: CargaFecha['extras']
  soloLectura?: boolean
}) {
  const { toast, confirmar } = useAvisos()
  // La transición dura hasta que la tabla de abajo ya muestra el resultado nuevo
  const [guardando, startTransition] = useTransition()
  const [local, setLocal] = useState<number | null>(partido.sets_local)
  const [visitante, setVisitante] = useState<number | null>(partido.sets_visit)
  const [mvp, setMvp] = useState<number | null>(partido.mvp_id)
  const [estado, setEstado] = useState<EstadoGuardado>({ tipo: 'nada' })
  const [desbloqueado, setDesbloqueado] = useState(false)

  const eqL = equipos[partido.local_id]
  const hora = partido.horario ? partido.horario.slice(0, 5) : '—'

  if (partido.visitante_id === null) {
    return (
      <div className="match libre">
        <span className="hora">{hora}</span>
        <span className="team l"><Escudo nombre={eqL?.nombre ?? '?'} color={eqL?.color} logo={eqL?.logo} /><span className="nm">{eqL?.nombre}</span></span>
        <span className="freetag">QUEDA LIBRE</span>
      </div>
    )
  }

  const eqV = equipos[partido.visitante_id]
  const bloqueado = cerrada && !desbloqueado
  const yaTenia = partido.sets_local !== null && partido.sets_visit !== null

  function guardar(nuevo: { local: number | null; visitante: number | null; mvp: number | null }) {
    const v = validarMarcador({ local: nuevo.local, visitante: nuevo.visitante }, fase)
    if (v.estado === 'incompleto') return setEstado({ tipo: 'nada' })
    if (v.estado === 'invalido') return setEstado({ tipo: 'mal', texto: v.motivo })

    setEstado({ tipo: 'guardando' })
    startTransition(async () => {
      let r: Resultado
      try {
        r = soloLectura
          ? await new Promise<Resultado>(ok => setTimeout(() => ok({ ok: true, data: null }), 900))
          : await guardarResultado({ partidoId: partido.id, local: nuevo.local, visitante: nuevo.visitante, mvpId: nuevo.mvp })
      } catch {
        r = { ok: false, error: 'No hay conexión. Revisá internet y volvé a elegir el resultado.' }
      }
      // Dentro de la transición: el aviso aparece junto con la tabla ya actualizada
      startTransition(() => {
        if (!r.ok) setEstado({ tipo: 'mal', texto: r.error })
        else if (soloLectura && !enVideo()) setEstado({ tipo: 'ok', texto: 'Vista previa: no se guardó' })
        else setEstado({ tipo: 'ok', texto: v.estado === 'vacio' ? 'Resultado borrado' : yaTenia ? 'Corregido · la tabla se actualizó' : 'Guardado' })
      })
    })
  }

  function cambiarSets(lado: 'local' | 'visitante', valor: string) {
    const n = valor === '' ? null : Number(valor)
    const nuevo = { local: lado === 'local' ? n : local, visitante: lado === 'visitante' ? n : visitante, mvp }
    if (lado === 'local') setLocal(n)
    else setVisitante(n)
    guardar(nuevo)
  }

  function cambiarMvp(valor: string) {
    const id = valor ? Number(valor) : null
    setMvp(id)
    // El MVP solo se guarda junto con un marcador completo (o borrado)
    const v = validarMarcador({ local, visitante }, fase)
    if (v.estado === 'valido' || v.estado === 'vacio') guardar({ local, visitante, mvp: id })
    else setEstado({ tipo: 'nada' })
  }

  async function corregir() {
    const ok = await confirmar({
      titulo: 'Corregir resultado',
      mensaje: `${eqL?.nombre} vs ${eqV?.nombre}`,
      aviso: 'Esta fecha está cerrada. Cambiar el resultado cambia la tabla de posiciones.',
      confirmar: 'Corregir',
    })
    if (ok) setDesbloqueado(true)
    else toast('Sin cambios')
  }

  const opciones = opcionesDeSets(fase)
  const jugadoresL = plantel[partido.local_id] ?? []
  const jugadoresV = plantel[partido.visitante_id] ?? []
  const mvpFuera = mvp !== null && ![...jugadoresL, ...jugadoresV].some(j => j.id === mvp) ? extras[mvp] : undefined
  const nombreJ = (j: JugadorOpcion) => j.apodo && j.apodo !== j.nombre ? `${j.nombre} (${j.apodo})` : j.nombre

  return (
    <div className={`match ${yaTenia ? 'cargado' : ''}`} aria-busy={guardando || undefined}>
      <span className="hora">{hora}</span>
      <span className="team l"><Escudo nombre={eqL?.nombre ?? '?'} color={eqL?.color} logo={eqL?.logo} /><span className="nm">{eqL?.nombre}</span></span>
      <span className="sel l">
        <select aria-label={`Sets de ${eqL?.nombre}`} value={local ?? ''} disabled={bloqueado} onChange={e => cambiarSets('local', e.target.value)}>
          <option value="">–</option>
          {opciones.map(n => <option key={n} value={n}>{n}</option>)}
        </select>
      </span>
      <span className="sep" aria-hidden="true">a</span>
      <span className="sel v">
        <select aria-label={`Sets de ${eqV?.nombre}`} value={visitante ?? ''} disabled={bloqueado} onChange={e => cambiarSets('visitante', e.target.value)}>
          <option value="">–</option>
          {opciones.map(n => <option key={n} value={n}>{n}</option>)}
        </select>
      </span>
      <span className="team v"><Escudo nombre={eqV?.nombre ?? '?'} color={eqV?.color} logo={eqV?.logo} /><span className="nm">{eqV?.nombre}</span></span>
      <span className="mvpwrap">
        {bloqueado ? (
          <Boton chico onClick={corregir} style={{ width: '100%' }}>Corregir</Boton>
        ) : (
          <select className="mvp" aria-label="MVP del partido" value={mvp ?? ''} onChange={e => cambiarMvp(e.target.value)}>
            <option value="">MVP…</option>
            {mvpFuera && <option value={mvpFuera.id}>{nombreJ(mvpFuera)} · fuera de la lista</option>}
            <optgroup label={eqL?.nombre}>{jugadoresL.map(j => <option key={`l${j.id}`} value={j.id}>{nombreJ(j)}</option>)}</optgroup>
            <optgroup label={eqV?.nombre}>{jugadoresV.map(j => <option key={`v${j.id}`} value={j.id}>{nombreJ(j)}</option>)}</optgroup>
          </select>
        )}
        <span className={`estado ${estado.tipo === 'ok' ? 'ok' : estado.tipo === 'mal' ? 'mal' : ''}`} role="status" aria-live="polite">
          {guardando || estado.tipo === 'guardando' ? <><Spinner /> Guardando…</> : estado.tipo === 'ok' ? `✓ ${estado.texto}` : estado.tipo === 'mal' ? estado.texto : ''}
        </span>
      </span>
    </div>
  )
}

function TablaFecha({ tabla }: { tabla: CargaFecha['tabla'] }) {
  const zonas = [...new Set(tabla.map(f => f.zona))]
  return (
    <Tarjeta titulo="Así queda la tabla" extra={<Pill>se recalcula sola</Pill>}>
      <p className="hint">Nadie suma puntos a mano: sale de los partidos cargados menos las sanciones.</p>
      {zonas.map(z => (
        <div key={z}>
          {zonas.length > 1 || z !== '-' ? <div className="grupo">{z === '-' ? 'Tabla' : `Zona ${z}`}</div> : null}
          <div className="scroller" style={{ marginBottom: 14 }}>
            <table>
              <thead><tr><th style={{ width: 38 }}>#</th><th>Equipo</th><th className="num">PJ</th><th className="num">PG</th><th className="num">PP</th><th className="num">PTS</th></tr></thead>
              <tbody>
                {tabla.filter(f => f.zona === z).map(f => (
                  <tr key={f.equipo_id}>
                    <td><span className={`pos ${f.posicion === 1 ? 'p1' : ''}`}>{f.posicion}</span></td>
                    <td><b>{f.equipo}</b>{f.descontados > 0 && <> <Pill tipo="due" title="Puntos descontados por sanción">−{f.descontados}</Pill></>}</td>
                    <td className="num">{f.pj}</td><td className="num">{f.pg}</td><td className="num">{f.pp}</td>
                    <td className="num"><span className="pts">{f.pts}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}
    </Tarjeta>
  )
}
