'use client'

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import type { PantallaSanciones } from '@/lib/admin/datos'
import { Encabezado } from '@/components/admin/shell'
import { SelectorTorneo } from '@/components/admin/selector-torneo'
import { Boton, Campo, Escudo, Pill, Tarjeta, Vacio, useAvisos } from '@/components/admin/ui'
import { crearSancion, quitarSancion } from '@/app/admin/(panel)/sanciones/acciones'

export function SancionesPantalla({ torneos, torneo, equipos, inscripciones, plantel, jugadores, sanciones, soloLectura, rutaBase = '/admin/sanciones' }:
  PantallaSanciones & { soloLectura?: boolean; rutaBase?: string }) {
  const router = useRouter()
  const { toast, confirmar } = useAvisos()
  const [pendiente, startTransition] = useTransition()

  const equiposTorneo = inscripciones.map(i => equipos.find(e => e.id === i.equipo_id)).filter(Boolean) as PantallaSanciones['equipos']
  const [equipoId, setEquipoId] = useState<number | ''>(equiposTorneo[0]?.id ?? '')
  const [jugadorId, setJugadorId] = useState<number | ''>('')
  const [causa, setCausa] = useState('')
  const [puntos, setPuntos] = useState(1)
  const [fechas, setFechas] = useState(0)

  const jugadoresDelEquipo = plantel.filter(p => p.equipo_id === equipoId).map(p => jugadores.find(j => j.id === p.jugador_id)).filter(Boolean) as PantallaSanciones['jugadores']
  const copas = torneos.filter(t => t.hereda_de === torneo?.id)
  const eq = (id: number) => equipos.find(e => e.id === id)
  const nombreTorneo = (id: number) => torneos.find(t => t.id === id)?.nombre ?? ''

  function agregar() {
    if (soloLectura) return toast('Vista previa: no se guarda nada')
    if (!torneo || equipoId === '') return toast('Elegí el equipo', 'mal')
    if (!causa.trim()) return toast('Falta la causa de la sanción', 'mal')
    startTransition(async () => {
      const r = await crearSancion({ torneoId: torneo.id, equipoId, jugadorId: jugadorId === '' ? null : jugadorId, causa, puntos, fechasSusp: fechas })
      if (!r.ok) return toast(r.error, 'mal')
      toast(puntos > 0 ? 'Sanción cargada · la tabla ya descuenta los puntos' : 'Sanción cargada')
      setCausa(''); setJugadorId(''); setPuntos(1); setFechas(0)
      router.refresh()
    })
  }

  async function quitar(id: number, nombre: string) {
    if (soloLectura) return toast('Vista previa: no se guarda nada')
    const ok = await confirmar({ titulo: 'Quitar sanción', mensaje: `¿Quitar la sanción de ${nombre}? Si descontaba puntos, la tabla los devuelve.`, confirmar: 'Quitar', peligro: true })
    if (!ok) return
    startTransition(async () => {
      const r = await quitarSancion(id)
      if (!r.ok) return toast(r.error, 'mal')
      toast('Sanción quitada')
      router.refresh()
    })
  }

  return (
    <>
      <Encabezado titulo="Sanciones"><SelectorTorneo torneos={torneos} actual={torneo} ruta={rutaBase} /></Encabezado>
      <div className="wrap">
        <Tarjeta titulo={`Nueva sanción${torneo ? ` · ${torneo.nombre}` : ''}`}>
          <p className="hint">Los puntos se descuentan solos de la tabla. Las fechas de suspensión son informativas: no tocan las posiciones.</p>
          <div className="row">
            <Campo etiqueta="Equipo">
              <select value={equipoId} onChange={e => { setEquipoId(e.target.value ? Number(e.target.value) : ''); setJugadorId('') }}>
                {equiposTorneo.length === 0 && <option value="">Este torneo no tiene equipos</option>}
                {equiposTorneo.map(e => <option key={e.id} value={e.id}>{e.nombre}</option>)}
              </select>
            </Campo>
            <Campo etiqueta="Jugador (opcional)">
              <select value={jugadorId} onChange={e => setJugadorId(e.target.value ? Number(e.target.value) : '')}>
                <option value="">— al equipo entero —</option>
                {jugadoresDelEquipo.map(j => <option key={j.id} value={j.id}>{j.nombre}</option>)}
              </select>
            </Campo>
          </div>
          <div className="row" style={{ marginTop: 10 }}>
            <Campo etiqueta="Causa" style={{ flex: '2 1 260px' }}><input value={causa} onChange={e => setCausa(e.target.value)} placeholder="Mala conducta con el árbitro" /></Campo>
            <Campo etiqueta="Puntos que se descuentan" style={{ flex: '0 1 150px' }}><input type="number" min={0} inputMode="numeric" value={puntos} onChange={e => setPuntos(Number(e.target.value) || 0)} /></Campo>
            <Campo etiqueta="Fechas de suspensión" style={{ flex: '0 1 150px' }}><input type="number" min={0} inputMode="numeric" value={fechas} onChange={e => setFechas(Number(e.target.value) || 0)} /></Campo>
            <Boton variante="pri" className="fijo" onClick={agregar} cargando={pendiente}>Agregar</Boton>
          </div>
          {puntos > 0 && (
            <div className="infobox">
              La sanción es del equipo: el descuento se ve en {torneo?.nombre ?? 'este torneo'}
              {copas.length
                ? ` y también en la copa donde juegue el equipo (${copas.map(c => c.nombre).join(' o ')}), porque arrastra sus puntos`
                : ' y en toda copa que después arrastre sus puntos'}.
            </div>
          )}
        </Tarjeta>

        <Tarjeta titulo="Cargadas" extra={<Pill>{sanciones.length}</Pill>}>
          {sanciones.length === 0 ? <Vacio>No hay sanciones cargadas.</Vacio> : (
            <div className="scroller"><table>
              <thead><tr><th>Equipo</th><th>Jugador</th><th>Causa</th><th>Torneo</th><th className="num">Puntos</th><th className="num">Fechas</th><th /></tr></thead>
              <tbody>
                {sanciones.map(s => {
                  const e = eq(s.equipo_id)
                  const j = jugadores.find(x => x.id === s.jugador_id)
                  return (
                    <tr key={s.id}>
                      <td><span style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Escudo nombre={e?.nombre ?? '?'} color={e?.color} logo={e?.logo} tamano="sm" /><b>{e?.nombre}</b></span></td>
                      <td>{j ? j.nombre : <span className="muted">todo el equipo</span>}</td>
                      <td>{s.causa}</td>
                      <td className="muted">{nombreTorneo(s.torneo_id)}</td>
                      <td className="num">{s.puntos ? <Pill tipo="due">−{s.puntos}</Pill> : '—'}</td>
                      <td className="num">{s.fechas_susp ? <Pill tipo="warnp">{s.fechas_susp}</Pill> : '—'}</td>
                      <td className="num"><Boton chico variante="danger" onClick={() => quitar(s.id, e?.nombre ?? '')}>Quitar</Boton></td>
                    </tr>
                  )
                })}
              </tbody>
            </table></div>
          )}
        </Tarjeta>
      </div>
    </>
  )
}
