import { cache } from 'react'
import { createPublicClient } from './supabase/server'
import { publicUrl } from './supabase/storage'
import type { Equipo, Posicion } from './types'

// Capa de datos del sitio público: lee de Supabase.
//
// Migración en curso (Etapa 1 del SPEC.md): las páginas importan todo desde acá.
// Lo que todavía no se migró sigue saliendo del Google Sheets a través de este
// export *. Cada función migrada se declara más abajo con la misma firma, y una
// declaración local le gana al export * con el mismo nombre, así que tapa a la
// del Sheets sin que las páginas ni los componentes se enteren.
export * from './google-sheets'

// --- Infraestructura --------------------------------------------------------

function db() {
  return createPublicClient()
}

// Si Supabase devuelve error, que la página falle con un mensaje claro en vez de
// mostrar una tabla vacía que parece correcta. Con ISR, si falla una
// revalidación se sigue sirviendo la última versión buena.
function sinError<T>(resultado: { data: unknown; error: { message: string } | null }, que: string): T {
  if (resultado.error) throw new Error(`[Supabase] No se pudo leer ${que}: ${resultado.error.message}`)
  return resultado.data as T
}

// Mismo slug que generaba la capa del Sheets, para no cambiar las URLs /equipos/[slug]
function generarSlug(valor: string): string {
  return valor
    .replace(/[​-‍﻿⁠]/g, '')
    .trim()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

// Colores por defecto si un equipo no tiene color cargado (los mismos del Sheets)
const COLORES_FALLBACK = ['#1a5f7a', '#e63946', '#2a9d8f', '#f4a261', '#e76f51', '#264653']

// --- Torneos ----------------------------------------------------------------

interface TorneoFila {
  id: number
  nombre: string
  grupo: string
  temporada: number
  orden: number
  hereda_de: number | null
}

// Torneos que se muestran en el sitio: entre los visibles (no los activos: un
// torneo terminado queda activo = false y visible = true), el grupo de la
// temporada más alta, ordenados por `orden`.
const getTorneosDelGrupoVisible = cache(async (): Promise<TorneoFila[]> => {
  const torneos = sinError<TorneoFila[]>(
    await db()
      .from('torneos')
      .select('id, nombre, grupo, temporada, orden, hereda_de')
      .eq('visible', true)
      .order('temporada', { ascending: false })
      .order('creado_en', { ascending: false }),
    'los torneos'
  )
  if (torneos.length === 0) return []

  const grupo = torneos[0].grupo
  return torneos.filter(t => t.grupo === grupo).sort((a, b) => a.orden - b.orden)
})

// La fase con la que arranca el grupo (la clasificación en la liga mixta): no
// hereda puntos de ningún torneo y es la de menor orden.
async function getTorneoClasificacion(): Promise<TorneoFila | null> {
  const torneos = await getTorneosDelGrupoVisible()
  return torneos.find(t => t.hereda_de === null) ?? null
}

// Las copas del grupo: los torneos que heredan puntos de otro, por `orden`.
// En la liga mixta la primera es la de Oro y la segunda la de Plata.
async function getTorneosCopa(): Promise<TorneoFila[]> {
  const torneos = await getTorneosDelGrupoVisible()
  return torneos.filter(t => t.hereda_de !== null)
}

// --- Equipos ----------------------------------------------------------------

interface EquipoFila {
  id: number
  nombre: string
  color: string | null
  escudo_url: string | null
}

// Todos los equipos de la base con la forma que esperan los componentes.
// `grupo` es la zona de la clasificación del grupo visible.
const getEquiposPorId = cache(async (): Promise<Map<string, Equipo>> => {
  const clasificacion = await getTorneoClasificacion()

  const [equiposRes, inscripcionesRes] = await Promise.all([
    db().from('equipos').select('id, nombre, color, escudo_url').order('id'),
    clasificacion
      ? db().from('inscripciones').select('equipo_id, zona').eq('torneo_id', clasificacion.id)
      : Promise.resolve({ data: [], error: null }),
  ])
  const equipos = sinError<EquipoFila[]>(equiposRes, 'los equipos')
  const inscripciones = sinError<{ equipo_id: number; zona: string }[]>(inscripcionesRes, 'las inscripciones')
  const zonaPorEquipo = new Map(inscripciones.map(i => [i.equipo_id, i.zona]))

  return new Map(
    equipos.map((e, index): [string, Equipo] => {
      const id = String(e.id)
      return [id, {
        id,
        nombre: e.nombre,
        slug: generarSlug(e.nombre),
        colorPrimario: e.color?.trim() || COLORES_FALLBACK[index % COLORES_FALLBACK.length],
        jugadores: [],
        grupo: zonaPorEquipo.get(e.id) === '2' ? '2' : '1',
        playoff: false,
        logo: e.escudo_url ? publicUrl(e.escudo_url) : undefined,
      }]
    })
  )
})

// --- Posiciones ---------------------------------------------------------------
// Todo sale de v_posiciones, que ya suma los puntos con el puntaje del torneo,
// resta las sanciones (también las que viajan con el arrastre), resuelve el
// arrastre entre fases y ordena con todos los desempates. Acá no se calcula ni
// se reordena nada: solo se pide ordenado por `posicion` y se adapta la forma.

interface PosicionFila {
  equipo_id: number
  pj: number
  pg: number
  pp: number
  g2: number
  p3: number
  descontados: number
  pts: number
  posicion: number
}

const COLUMNAS_POSICION = 'equipo_id, pj, pg, pp, g2, p3, descontados, pts, posicion'

function aPosicion(fila: PosicionFila, equipos: Map<string, Equipo>): Posicion {
  const equipo = equipos.get(String(fila.equipo_id))
  if (!equipo) throw new Error(`[Supabase] v_posiciones trae el equipo ${fila.equipo_id}, que no está en la tabla equipos`)

  return {
    equipo,
    posicion: fila.posicion,
    pj: fila.pj,
    pg: fila.pg,
    pp: fila.pp,
    g2: fila.g2,
    p3: fila.p3,
    pts: fila.pts,
    puntosDescontados: fila.descontados,
  }
}

// Tabla de una zona de la clasificación ('1' o '2', igual en la base que en el sitio)
export async function getTablaPosicionesPorGrupo(grupo: '1' | '2'): Promise<Posicion[]> {
  const clasificacion = await getTorneoClasificacion()
  if (!clasificacion) return []

  const [filasRes, equipos] = await Promise.all([
    db()
      .from('v_posiciones')
      .select(COLUMNAS_POSICION)
      .eq('torneo_id', clasificacion.id)
      .eq('zona', grupo)
      .order('posicion'),
    getEquiposPorId(),
  ])

  return sinError<PosicionFila[]>(filasRes, 'v_posiciones').map(f => aPosicion(f, equipos))
}

// Tabla de un torneo entero (todas sus zonas juntas, como en las copas, que no
// tienen zona). Incluye el arrastre de la clasificación y las sanciones que
// viajan con él: los resuelve v_posiciones.
async function getTablaDeTorneo(torneoId: number): Promise<Posicion[]> {
  const [filasRes, equipos] = await Promise.all([
    db()
      .from('v_posiciones')
      .select(COLUMNAS_POSICION)
      .eq('torneo_id', torneoId)
      .order('posicion'),
    getEquiposPorId(),
  ])

  return sinError<PosicionFila[]>(filasRes, 'v_posiciones').map(f => aPosicion(f, equipos))
}

// Tabla de la Copa de Oro o de Plata del grupo visible. Si esa copa todavía no
// existe o no está visible, devuelve [] (la página muestra "todavía no hay
// equipos clasificados").
export async function getTablaPosicionesPorTorneo(torneo: 'copaDeOro' | 'copaDePlata'): Promise<Posicion[]> {
  const copas = await getTorneosCopa()
  const copa = copas[torneo === 'copaDeOro' ? 0 : 1]
  return copa ? getTablaDeTorneo(copa.id) : []
}
