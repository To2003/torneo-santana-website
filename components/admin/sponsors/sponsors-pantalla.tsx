'use client'

import { useOptimistic, useState } from 'react'
import type { PantallaSponsors, SponsorAdmin } from '@/lib/admin/datos'
import type { Sponsor } from '@/lib/types'
import { Encabezado } from '@/components/admin/shell'
import { Boton, Campo, Interruptor, Modal, Pill, Tarjeta, Vacio, useAccion, useAvisos } from '@/components/admin/ui'
import { subirImagenPublica } from '@/components/admin/subir'
import { TarjetaPopup, TarjetaSponsor, TiraSponsors } from '@/components/sponsors/sponsors'
import { cambiarActivoSponsor, guardarPopup, guardarSponsor, quitarSponsor, type DatosSponsor } from '@/app/admin/(panel)/sponsors/acciones'

const NIVELES: Record<string, { nombre: string; donde: string }> = {
  vip: { nombre: 'VIP', donde: 'Franja “Presentado por” bajo el encabezado, y el pop-up si está prendido' },
  banner: { nombre: 'Banner', donde: 'Entre secciones de la portada' },
  tira: { nombre: 'Tira', donde: 'Tira de logos al pie de todas las páginas' },
}

const hoy = () => new Date().toISOString().slice(0, 10)

function vigente(s: SponsorAdmin) {
  const h = hoy()
  if (s.desde && s.desde > h) return 'todavía no empezó'
  if (s.hasta && s.hasta < h) return 'vencido'
  return null
}

export function SponsorsPantalla({ sponsors, stats, popup, soloLectura }: PantallaSponsors & { soloLectura?: boolean }) {
  const { correr, ocupado } = useAccion(soloLectura)
  const [editando, setEditando] = useState<SponsorAdmin | 'nuevo' | null>(null)
  const [pop, setPop] = useState(popup)

  const stat = (id: number) => stats.find(x => x.sponsor_id === id)

  return (
    <>
      <Encabezado titulo="Sponsors"><Boton variante="pri" onClick={() => setEditando('nuevo')}>Nuevo sponsor</Boton></Encabezado>
      <div className="wrap">
        <Tarjeta titulo="Sponsors">
          <p className="hint">Tres espacios: VIP (bajo el encabezado y pop-up), banner (entre secciones de la portada) y tira (al pie). Solo se ven los publicados y dentro de sus fechas. Si no hay ninguno, el sitio no deja huecos.</p>
          {sponsors.length === 0 ? <Vacio>Todavía no hay sponsors cargados.</Vacio> : (
            <div className="filas">
              {sponsors.map(s => <FilaSponsor key={s.id} s={s} st={stat(s.id)} soloLectura={soloLectura} onEditar={() => setEditando(s)} />)}
            </div>
          )}
        </Tarjeta>

        <Tarjeta titulo="Pop-up de sponsor VIP">
          <p className="hint">Una tarjeta chica abajo de la pantalla con el primer sponsor VIP. Sale una vez cada tantas horas por persona, se cierra con la × o con Escape y nunca tapa la página.</p>
          <div className="row" style={{ alignItems: 'center' }}>
            <span className="tog fijo"><Interruptor activo={pop.activo} etiqueta="Pop-up prendido" onCambio={v => setPop({ ...pop, activo: v })} /> Prendido</span>
            <Campo etiqueta="Cada cuántas horas" style={{ flex: '0 1 170px' }}><input type="number" min={1} inputMode="numeric" value={pop.frecuencia_horas} onChange={e => setPop({ ...pop, frecuencia_horas: Number(e.target.value) || 1 })} /></Campo>
            <Boton className="fijo" variante="pri" cargando={ocupado('popup')} onClick={() => correr('popup', () => guardarPopup(pop.activo, pop.frecuencia_horas), { ok: 'Pop-up guardado' })}>Guardar</Boton>
          </div>
        </Tarjeta>
      </div>
      {editando && <FormSponsor sponsor={editando === 'nuevo' ? null : editando} soloLectura={soloLectura} onCerrar={() => setEditando(null)} />}
    </>
  )
}

function FilaSponsor({ s, st, soloLectura, onEditar }: { s: SponsorAdmin; st?: PantallaSponsors['stats'][number]; soloLectura?: boolean; onEditar: () => void }) {
  const { confirmar } = useAvisos()
  const { correr, ocupado, pendiente } = useAccion(soloLectura)
  const [activo, setActivo] = useOptimistic(s.activo)
  const fuera = vigente(s)
  return (
    <div className={`fila${pendiente ? ' ocupada' : ''}`} aria-busy={pendiente || undefined}>
      <span className="principal">
        <span className="crest lg" style={{ background: '#fff', border: '1px solid var(--line)', borderRadius: 8 }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- logo chico en el panel */}
          {s.logo ? <img src={s.logo} alt="" style={{ objectFit: 'contain' }} /> : null}
        </span>
        <span style={{ minWidth: 0 }}>
          <b>{s.nombre}</b>
          <span className="detalle">
            {NIVELES[s.nivel]?.nombre ?? s.nivel} · orden {s.orden ?? 0}
            {s.desde || s.hasta ? ` · ${s.desde ?? '…'} a ${s.hasta ?? '…'}` : ''}
            {` · ${st?.clics_total ?? 0} clics (${st?.clics_30d ?? 0} en 30 días)`}
          </span>
        </span>
      </span>
      <Pill tipo={activo && !fuera ? 'on' : 'off'}>{!activo ? 'PAUSADO' : fuera ? fuera.toUpperCase() : 'PUBLICADO'}</Pill>
      <div className="acciones">
        <Boton chico disabled={pendiente} cargando={ocupado('activo')} trabajando={s.activo ? 'Pausando…' : 'Publicando…'}
          onClick={() => correr('activo', () => cambiarActivoSponsor(s.id, !s.activo), { optimista: () => setActivo(!s.activo), ok: s.activo ? `${s.nombre} pausado` : `${s.nombre} publicado` })}>
          {s.activo ? 'Pausar' : 'Publicar'}
        </Boton>
        <Boton chico disabled={pendiente} onClick={onEditar}>Editar</Boton>
        <Boton chico variante="danger" disabled={pendiente} cargando={ocupado('quitar')} trabajando="Quitando…" onClick={async () => {
          if (await confirmar({ titulo: 'Quitar sponsor', mensaje: `Se va a quitar ${s.nombre} de la lista. Si solo querés sacarlo del sitio, pausalo.`, confirmar: 'Quitar', peligro: true }))
            correr('quitar', () => quitarSponsor(s.id), { ok: `${s.nombre} quitado` })
        }}>Quitar</Boton>
      </div>
    </div>
  )
}

function FormSponsor({ sponsor, soloLectura, onCerrar }: { sponsor: SponsorAdmin | null; soloLectura?: boolean; onCerrar: () => void }) {
  const { correr, pendiente } = useAccion(soloLectura)
  const [paso, setPaso] = useState('Guardando…')
  const [d, setD] = useState<DatosSponsor>({
    nombre: sponsor?.nombre ?? '', nivel: (sponsor?.nivel as DatosSponsor['nivel']) ?? 'tira', link: sponsor?.link ?? '', texto: sponsor?.texto ?? '', boton: sponsor?.boton ?? '',
    desde: sponsor?.desde ?? null, hasta: sponsor?.hasta ?? null, orden: sponsor?.orden ?? 0, activo: sponsor?.activo ?? false,
  })
  const [archivo, setArchivo] = useState<File | null>(null)
  const [logo, setLogo] = useState<string | null>(sponsor?.logo ?? null)

  // Cómo se ve en el espacio elegido, con los componentes del sitio
  const muestra: Sponsor = { id: sponsor?.id ?? 0, nombre: d.nombre || 'Nombre del sponsor', nivel: d.nivel, logo: logo ?? undefined, link: d.link || undefined, texto: d.texto || undefined, boton: d.boton || undefined }

  function guardar() {
    correr('guardar', async () => {
      let logo_url: string | undefined
      if (archivo) {
        setPaso('Subiendo logo…')
        const s = await subirImagenPublica('sponsors', archivo, d.nombre || 'sponsor', 600)
        if (!s.ok) return s
        logo_url = s.path
      }
      setPaso('Guardando…')
      return guardarSponsor(sponsor?.id ?? null, { ...d, logo_url })
    }, {
      ok: sponsor ? 'Sponsor guardado' : d.activo ? `${d.nombre} publicado` : `${d.nombre} agregado, todavía sin publicar`,
      alTerminar: onCerrar, alFallar: () => setPaso('Guardando…'),
    })
  }

  return (
    <Modal abierto ancho titulo={sponsor ? `Editar ${sponsor.nombre}` : 'Nuevo sponsor'} onCerrar={onCerrar}
      pie={<><Boton onClick={onCerrar} disabled={pendiente}>Cancelar</Boton><Boton variante="pri" onClick={guardar} cargando={pendiente} trabajando={paso}>Guardar</Boton></>}>
      <div className="pila">
        <div className="row">
          <Campo etiqueta="Nombre" style={{ flex: '2 1 200px' }}><input value={d.nombre} onChange={e => setD({ ...d, nombre: e.target.value })} placeholder="Kinesiología Tigre" /></Campo>
          <Campo etiqueta="Espacio"><select value={d.nivel} onChange={e => setD({ ...d, nivel: e.target.value as DatosSponsor['nivel'] })}>
            {Object.entries(NIVELES).map(([k, v]) => <option key={k} value={k}>{v.nombre}</option>)}</select></Campo>
        </div>
        <p className="hint" style={{ margin: 0 }}>{NIVELES[d.nivel].donde}</p>
        <div className="row">
          <Campo etiqueta="Link (opcional)" style={{ flex: '2 1 220px' }}><input type="url" inputMode="url" value={d.link} onChange={e => setD({ ...d, link: e.target.value })} placeholder="https://…" /></Campo>
          <Campo etiqueta="Orden" style={{ flex: '0 1 100px' }}><input type="number" inputMode="numeric" value={d.orden} onChange={e => setD({ ...d, orden: Number(e.target.value) || 0 })} /></Campo>
        </div>
        <div className="row">
          <Campo etiqueta="Texto corto (opcional)" ayuda="Una o dos líneas debajo del nombre" style={{ flex: '2 1 220px' }}><input value={d.texto} maxLength={90} onChange={e => setD({ ...d, texto: e.target.value })} placeholder="Turnos al 11 5555-5555" /></Campo>
          <Campo etiqueta="Texto del botón" ayuda="Si queda vacío dice “Visitar”" style={{ flex: '1 1 150px' }}><input value={d.boton} maxLength={24} onChange={e => setD({ ...d, boton: e.target.value })} placeholder="Ver trabajos" /></Campo>
        </div>
        <div className="row">
          <Campo etiqueta="Desde (opcional)"><input type="date" value={d.desde ?? ''} onChange={e => setD({ ...d, desde: e.target.value || null })} /></Campo>
          <Campo etiqueta="Hasta (opcional)"><input type="date" value={d.hasta ?? ''} onChange={e => setD({ ...d, hasta: e.target.value || null })} /></Campo>
        </div>
        <Campo etiqueta="Logo" ayuda="PNG con fondo transparente o JPG. Se achica solo.">
          <input type="file" accept="image/jpeg,image/png,image/webp" onChange={e => { const f = e.target.files?.[0] ?? null; setArchivo(f); if (f) setLogo(URL.createObjectURL(f)) }} />
        </Campo>
        <span className="tog"><Interruptor activo={d.activo} etiqueta="Publicado" onCambio={v => setD({ ...d, activo: v })} /> Publicado</span>

        <div className="grupo" style={{ marginTop: 6 }}>Así se ve</div>
        {/* La tarjeta real de cada espacio, sobre el fondo del sitio */}
        <div className="vista-sponsor" aria-hidden="true" inert>
          {d.nivel === 'vip' && <TarjetaSponsor sponsor={muestra} lugar="franja" clase="" rotulo={<>Presentado<br />por</>} />}
          {d.nivel === 'banner' && <TarjetaSponsor sponsor={muestra} lugar="banner" clase="banner" rotulo="Sponsor" />}
          {d.nivel === 'tira' && <TiraSponsors sponsors={[muestra]} />}
          {d.nivel === 'vip' && <>
            <div className="grupo" style={{ color: '#9aa6cc', margin: '14px 0 8px' }}>Pop-up (compu y celular)</div>
            <TarjetaPopup sponsor={muestra} estatica />
          </>}
        </div>
      </div>
    </Modal>
  )
}
