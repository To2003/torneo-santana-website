'use client'

import { useState } from 'react'
import type { EquipoAdmin, PantallaPlantel } from '@/lib/admin/datos'
import { Encabezado } from '@/components/admin/shell'
import { SelectorTorneo } from '@/components/admin/selector-torneo'
import { Boton, Campo, Escudo, Interruptor, Modal, Pill, Tarjeta, Vacio, useAccion, useAvisos } from '@/components/admin/ui'
import { subirImagenPublica } from '@/components/admin/subir'
import { crearEquipo, editarEquipo } from '@/app/admin/(panel)/equipos/acciones'

export function EquiposPantalla({ torneos, torneo, equipos, inscripciones, plantel, soloLectura, rutaBase = '/admin/equipos' }:
  PantallaPlantel & { soloLectura?: boolean; rutaBase?: string }) {
  const [editando, setEditando] = useState<EquipoAdmin | 'nuevo' | null>(null)

  const zonaDe = (id: number) => inscripciones.find(i => i.equipo_id === id)?.zona
  const zonas = [...new Set(inscripciones.map(i => i.zona))].sort()
  const jugadores = (id: number) => plantel.filter(p => p.equipo_id === id).length
  const sinInscribir = equipos.filter(e => zonaDe(e.id) === undefined)

  const tarjeta = (e: EquipoAdmin) => (
    <div key={e.id} className="tcard">
      <Escudo nombre={e.nombre} color={e.color} logo={e.logo} tamano="lg" />
      <span className="meta">
        <span className="nm">{e.nombre}</span>
        <span className="sm">{zonaDe(e.id) !== undefined ? `${jugadores(e.id)} jugadores` : 'no juega este torneo'}{!e.activo ? ' · inactivo' : ''}</span>
      </span>
      <Boton chico onClick={() => setEditando(e)}>Editar</Boton>
    </div>
  )

  return (
    <>
      <Encabezado titulo="Equipos">
        <SelectorTorneo torneos={torneos} actual={torneo} ruta={rutaBase} />
        <Boton variante="pri" onClick={() => setEditando('nuevo')}>Nuevo equipo</Boton>
      </Encabezado>
      <div className="wrap">
        <Tarjeta titulo="Equipos" extra={<Pill>{equipos.length}</Pill>}>
          <p className="hint">El escudo se sube acá y se usa en todo el sitio. La zona y en qué torneos juega cada equipo se manejan en Torneos → Equipos.</p>
          {equipos.length === 0 && <Vacio>Todavía no hay equipos.</Vacio>}
          {zonas.map(z => (
            <div key={z}>
              <div className="grupo">{z === '-' ? (torneo?.nombre ?? 'Torneo') : `Zona ${z}`}</div>
              <div className="grid">{equipos.filter(e => zonaDe(e.id) === z).map(tarjeta)}</div>
            </div>
          ))}
          {sinInscribir.length > 0 && <>
            <div className="grupo">{torneo ? `No juegan ${torneo.nombre}` : 'Equipos'}</div>
            <div className="grid">{sinInscribir.map(tarjeta)}</div>
          </>}
        </Tarjeta>
      </div>
      {editando && <FormEquipo equipo={editando === 'nuevo' ? null : editando} soloLectura={soloLectura} onCerrar={() => setEditando(null)} />}
    </>
  )
}

function FormEquipo({ equipo, soloLectura, onCerrar }: { equipo: EquipoAdmin | null; soloLectura?: boolean; onCerrar: () => void }) {
  const { toast } = useAvisos()
  const { correr, pendiente } = useAccion(soloLectura)
  const [paso, setPaso] = useState('Guardando…')
  const [nombre, setNombre] = useState(equipo?.nombre ?? '')
  const [color, setColor] = useState(equipo?.color || '#2F6F8F')
  const [activo, setActivo] = useState(equipo?.activo ?? true)
  const [archivo, setArchivo] = useState<File | null>(null)
  const [vista, setVista] = useState<string | null>(equipo?.logo ?? null)

  function elegir(f: File | null) {
    setArchivo(f)
    if (f) setVista(URL.createObjectURL(f))
  }

  function guardar() {
    if (!nombre.trim()) return toast('Falta el nombre del equipo', 'mal')
    correr('guardar', async () => {
      let escudo_url: string | undefined
      if (archivo) {
        // Escudos chicos: 600 px de lado mayor alcanzan para todo el sitio
        setPaso('Subiendo escudo…')
        const subida = await subirImagenPublica('escudos', archivo, nombre, 600)
        if (!subida.ok) return subida
        escudo_url = subida.path
      }
      setPaso(equipo ? 'Guardando…' : 'Creando…')
      const datos = { nombre, color, activo, escudo_url }
      return equipo ? editarEquipo(equipo.id, datos) : crearEquipo(datos)
    }, { ok: equipo ? 'Equipo guardado' : `${nombre} creado`, alTerminar: onCerrar, alFallar: () => setPaso('Guardando…') })
  }

  return (
    <Modal abierto titulo={equipo ? `Editar ${equipo.nombre}` : 'Nuevo equipo'} onCerrar={onCerrar}
      pie={<><Boton onClick={onCerrar} disabled={pendiente}>Cancelar</Boton><Boton variante="pri" onClick={guardar} cargando={pendiente} trabajando={paso}>{equipo ? 'Guardar' : 'Crear'}</Boton></>}>
      <div className="pila">
        <div className="row">
          <Campo etiqueta="Nombre" style={{ flex: '2 1 200px' }}><input value={nombre} onChange={e => setNombre(e.target.value)} /></Campo>
          <Campo etiqueta="Color" style={{ flex: '0 1 90px' }}><input type="color" value={color} onChange={e => setColor(e.target.value)} /></Campo>
        </div>
        <div className="row" style={{ alignItems: 'center' }}>
          <Escudo nombre={nombre || '?'} color={color} logo={vista} tamano="lg" />
          <Campo etiqueta="Escudo" ayuda="JPG, PNG o WEBP. Se achica solo antes de subir." style={{ flex: '1 1 220px' }}>
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={e => elegir(e.target.files?.[0] ?? null)} />
          </Campo>
        </div>
        <span className="tog"><Interruptor activo={activo} etiqueta="Equipo activo" onCambio={setActivo} /> Activo (los inactivos no aparecen para inscribir)</span>
      </div>
    </Modal>
  )
}
