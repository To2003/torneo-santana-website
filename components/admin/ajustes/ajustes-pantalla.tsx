'use client'

import { useOptimistic, useState } from 'react'
import type { PantallaAjustes, TorneoAdmin } from '@/lib/admin/datos'
import { Encabezado } from '@/components/admin/shell'
import { Boton, Campo, InterruptorAccion, Modal, Pill, Tarjeta, Vacio, useAccion, useAvisos } from '@/components/admin/ui'
import { cambiarRolAdmin, guardarConfig, guardarPuntaje, quitarAdmin, vincularAdmin } from '@/app/admin/(panel)/ajustes/acciones'

const SECCIONES: [string, string, string][] = [
  ['seccion_tienda', 'Tienda', 'La página /tienda (si se apaga, dice “Tienda cerrada”).'],
  ['seccion_instagram', 'Instagram', 'El carrusel de posteos de la portada.'],
  ['seccion_sanciones', 'Sanciones', 'La tarjeta de sanciones de la portada.'],
  ['seccion_playoffs', 'Playoffs', 'Las llaves de playoff en la portada y en /tablas.'],
  ['seccion_palmares', 'Palmarés', 'Las estrellas de campeón junto a los equipos.'],
]

export function AjustesPantalla({ config, torneos, admins, soloLectura }: PantallaAjustes & { soloLectura?: boolean }) {
  const { confirmar } = useAvisos()
  const { correr, ocupado, pendiente } = useAccion(soloLectura)
  const horarios = (config.horarios_fecha ?? {}) as { dia?: string; desde?: string; lugar?: string }
  const asc = (config.ascensos_descensos ?? {}) as { bajan?: number | null; suben?: number | null }
  const [h, setH] = useState({ dia: horarios.dia ?? '', desde: horarios.desde ?? '', lugar: horarios.lugar ?? '' })
  const [a, setA] = useState({ bajan: asc.bajan?.toString() ?? '', suben: asc.suben?.toString() ?? '' })
  const [nuevo, setNuevo] = useState<{ userId: string; nombre: string; rol: string } | null>(null)

  async function cambiarFuente(clave: 'fuente_tienda' | 'fuente_instagram', nombre: string) {
    const actual = config[clave] === 'db' ? 'db' : 'sheet'
    const nueva = actual === 'db' ? 'sheet' : 'db'
    const ok = await confirmar({
      titulo: `${nombre}: ${nueva === 'db' ? 'pasar a la base' : 'volver al Sheet'}`,
      mensaje: nueva === 'db'
        ? `El sitio va a mostrar ${nombre.toLowerCase()} con lo cargado en “Tienda e Instagram”. Revisá antes que esté completo (con imágenes).`
        : `El sitio vuelve a mostrar ${nombre.toLowerCase()} del Google Sheet.`,
      confirmar: 'Cambiar',
    })
    if (ok) correr(clave, () => guardarConfig(clave, nueva), { ok: `${nombre}: ahora sale ${nueva === 'db' ? 'de la base' : 'del Sheet'}` })
  }

  const num = (v: string) => (v.trim() === '' ? null : Number(v))

  return (
    <>
      <Encabezado titulo="Ajustes" />
      <div className="wrap">
        <Tarjeta titulo="Secciones del sitio">
          <p className="hint">Prendé y apagá lo que se ve en la página pública sin tocar código.</p>
          {SECCIONES.map(([clave, nombre, ayuda]) => (
            <div key={clave} className="tog" style={{ padding: '10px 0', borderBottom: '1px solid var(--line)' }}>
              <InterruptorAccion activo={config[clave] !== false} etiqueta={nombre} soloLectura={soloLectura}
                accion={v => guardarConfig(clave, v)} mensaje={v => `${nombre} ${v ? 'visible' : 'oculta'}`} />
              <span><b>{nombre}</b> <span className="muted" style={{ fontSize: 12.5 }}>· {ayuda}</span></span>
            </div>
          ))}
        </Tarjeta>

        <Tarjeta titulo="De dónde salen la tienda e Instagram">
          <p className="hint">Mientras dice “Sheet”, el sitio sigue mostrando lo del Google Sheet. Pasalo a “Base” cuando lo cargado en “Tienda e Instagram” esté completo.</p>
          {([['fuente_tienda', 'Tienda'], ['fuente_instagram', 'Instagram']] as const).map(([clave, nombre]) => (
            <div key={clave} className="row" style={{ alignItems: 'center', padding: '8px 0' }}>
              <b style={{ flex: '1 1 120px' }}>{nombre}</b>
              <Pill tipo={config[clave] === 'db' ? 'on' : 'warnp'}>{config[clave] === 'db' ? 'BASE' : 'SHEET'}</Pill>
              <Boton chico className="fijo" cargando={ocupado(clave)} trabajando="Cambiando…" onClick={() => cambiarFuente(clave, nombre)}>{config[clave] === 'db' ? 'Volver al Sheet' : 'Pasar a la base'}</Boton>
            </div>
          ))}
        </Tarjeta>

        <Tarjeta titulo="Lugar y hora por defecto">
          <p className="hint">Cada torneo tiene sus propios días y horarios (Torneos → Editar → Días y horarios). Esto se usa cuando un horario no dice el lugar, y en la portada si ningún torneo tiene días cargados.</p>
          <div className="row">
            <Campo etiqueta="Día"><input value={h.dia} onChange={e => setH({ ...h, dia: e.target.value })} placeholder="domingo" /></Campo>
            <Campo etiqueta="Desde"><input value={h.desde} inputMode="numeric" onChange={e => setH({ ...h, desde: e.target.value })} placeholder="13:30" /></Campo>
            <Campo etiqueta="Lugar" style={{ flex: '2 1 220px' }}><input value={h.lugar} onChange={e => setH({ ...h, lugar: e.target.value })} /></Campo>
            <Boton className="fijo" variante="pri" cargando={ocupado('horarios')} onClick={() => correr('horarios', () => guardarConfig('horarios_fecha', h), { ok: 'Guardado' })}>Guardar</Boton>
          </div>
        </Tarjeta>

        <Tarjeta titulo="Ascensos y descensos (2027)">
          <p className="hint">Cuántos bajan de la zona A y cuántos suben de la B al final de la liga. Por ahora solo se guarda: todavía no hay nada que lo use.</p>
          <div className="row">
            <Campo etiqueta="Bajan de A"><input type="number" min={0} inputMode="numeric" value={a.bajan} onChange={e => setA({ ...a, bajan: e.target.value })} /></Campo>
            <Campo etiqueta="Suben de B"><input type="number" min={0} inputMode="numeric" value={a.suben} onChange={e => setA({ ...a, suben: e.target.value })} /></Campo>
            <Boton className="fijo" variante="pri" cargando={ocupado('ascensos')} onClick={() => correr('ascensos', () => guardarConfig('ascensos_descensos', { bajan: num(a.bajan), suben: num(a.suben) }), { ok: 'Guardado' })}>Guardar</Boton>
          </div>
        </Tarjeta>

        <Tarjeta titulo="Puntaje por torneo">
          <p className="hint">Si cambiás un número, todas las posiciones de ese torneo se recalculan solas.</p>
          {torneos.length === 0 ? <Vacio>No hay torneos.</Vacio> : torneos.map(t => <FilaPuntaje key={t.id} torneo={t} guardando={ocupado(`puntaje-${t.id}`)} onGuardar={p => correr(`puntaje-${t.id}`, () => guardarPuntaje(t.id, p), { ok: `Puntaje de ${t.nombre} guardado · la tabla se recalculó` })} />)}
        </Tarjeta>

        <Tarjeta titulo="Quién entra al panel" extra={<Boton chico onClick={() => setNuevo({ userId: '', nombre: '', rol: 'resultados' })}>Sumar persona</Boton>}>
          <p className="hint">“Solo resultados” ve la carga de fecha y nada más: ni plata ni sponsors.</p>
          <div className="filas">
            {admins.map(x => <FilaAdmin key={x.user_id} x={x} soloLectura={soloLectura} />)}
          </div>
        </Tarjeta>
      </div>

      {nuevo && (
        <Modal abierto titulo="Sumar al panel" onCerrar={() => setNuevo(null)}
          pie={<><Boton onClick={() => setNuevo(null)} disabled={pendiente}>Cancelar</Boton><Boton variante="pri" cargando={ocupado('vincular')} trabajando="Sumando…" onClick={() => correr('vincular', () => vincularAdmin(nuevo.userId, nuevo.nombre, nuevo.rol), { ok: `${nuevo.nombre} ya puede entrar`, alTerminar: () => setNuevo(null) })}>Sumar</Boton></>}>
          <ol className="hint" style={{ paddingLeft: 18 }}>
            <li>Toto crea el usuario (mail y contraseña) en Supabase → Authentication → Users.</li>
            <li>Copia el “User UID” de esa persona y lo pega acá.</li>
          </ol>
          <div className="pila">
            <Campo etiqueta="User UID"><input value={nuevo.userId} onChange={e => setNuevo({ ...nuevo, userId: e.target.value })} placeholder="1b2c3d4e-…" autoComplete="off" /></Campo>
            <Campo etiqueta="Nombre"><input value={nuevo.nombre} onChange={e => setNuevo({ ...nuevo, nombre: e.target.value })} placeholder="Mesa de control" /></Campo>
            <Campo etiqueta="Permiso"><select value={nuevo.rol} onChange={e => setNuevo({ ...nuevo, rol: e.target.value })}><option value="resultados">Solo resultados</option><option value="admin">Administrador</option></select></Campo>
          </div>
        </Modal>
      )}
    </>
  )
}

function FilaAdmin({ x, soloLectura }: { x: PantallaAjustes['admins'][number]; soloLectura?: boolean }) {
  const { confirmar } = useAvisos()
  const { correr, ocupado, pendiente } = useAccion(soloLectura)
  // El permiso cambia en el acto; si la base lo rechaza, vuelve al anterior
  const [rol, setRol] = useOptimistic(x.rol)
  return (
    <div className={`fila${pendiente ? ' ocupada' : ''}`} aria-busy={pendiente || undefined}>
      <span className="principal"><span style={{ minWidth: 0 }}><b>{x.nombre || 'Sin nombre'}</b><span className="detalle">{x.user_id}</span></span></span>
      <select className="ctrl fijo" style={{ width: 'auto' }} aria-label={`Permiso de ${x.nombre}`} value={rol} disabled={pendiente}
        onChange={e => { const nuevo = e.target.value; correr('rol', () => cambiarRolAdmin(x.user_id, nuevo), { optimista: () => setRol(nuevo), ok: 'Permiso cambiado' }) }}>
        <option value="admin">Administrador</option><option value="resultados">Solo resultados</option>
      </select>
      <div className="acciones">
        <Boton chico variante="danger" disabled={pendiente} cargando={ocupado('sacar')} trabajando="Sacando…" onClick={async () => { if (await confirmar({ titulo: 'Sacar del panel', mensaje: `${x.nombre || 'Esta persona'} no va a poder entrar más al panel.`, confirmar: 'Sacar', peligro: true })) correr('sacar', () => quitarAdmin(x.user_id), { ok: 'Ya no entra al panel' }) }}>Sacar</Boton>
      </div>
    </div>
  )
}

function FilaPuntaje({ torneo, onGuardar, guardando }: { torneo: TorneoAdmin; guardando: boolean; onGuardar: (p: { pts_g20: number; pts_g21: number; pts_p12: number; pts_p02: number }) => void }) {
  const [p, setP] = useState({ pts_g20: torneo.pts_g20, pts_g21: torneo.pts_g21, pts_p12: torneo.pts_p12, pts_p02: torneo.pts_p02 })
  const cambio = p.pts_g20 !== torneo.pts_g20 || p.pts_g21 !== torneo.pts_g21 || p.pts_p12 !== torneo.pts_p12 || p.pts_p02 !== torneo.pts_p02
  const campo = (k: keyof typeof p, etiqueta: string) => (
    <Campo etiqueta={etiqueta} style={{ flex: '1 1 90px' }}><input type="number" min={0} inputMode="numeric" value={p[k]} onChange={e => setP({ ...p, [k]: Number(e.target.value) || 0 })} /></Campo>
  )
  return (
    <div className="row" style={{ alignItems: 'flex-end', padding: '8px 0', borderBottom: '1px solid var(--line)' }}>
      <b style={{ flex: '2 1 180px', alignSelf: 'center' }}>{torneo.nombre}</b>
      {campo('pts_g20', 'Ganar 2-0')}{campo('pts_g21', 'Ganar 2-1')}{campo('pts_p12', 'Perder 1-2')}{campo('pts_p02', 'Perder 0-2')}
      <Boton className="fijo" disabled={!cambio} cargando={guardando} onClick={() => onGuardar(p)}>Guardar</Boton>
    </div>
  )
}
