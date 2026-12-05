import { cache } from 'react'
import { createPublicClient } from './supabase/server'
import { publicUrl } from './supabase/storage'
import { armarLlave } from './llaves'
import type { Equipo, Llave, Partido, PestanaTablas, Posicion, TablaGrupo } from './types'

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
  visible: boolean
}

const COLUMNAS_TORNEO = 'id, nombre, grupo, temporada, orden, hereda_de, visible'

interface GrupoVisible {
  // Los torneos visibles del grupo, por `orden`
  visibles: TorneoFila[]
  // Todos los torneos del grupo, visibles o no (para saber si un torneo tiene
  // copas que heredan de él aunque todavía estén ocultas)
  todos: TorneoFila[]
}

// El grupo que se muestra en el sitio: entre los torneos visibles (no los
// activos: un torneo terminado queda activo = false y visible = true), el grupo
// de la temporada más alta.
const getGrupoVisible = cache(async (): Promise<GrupoVisible> => {
  const visibles = sinError<TorneoFila[]>(
    await db()
      .from('torneos')
      .select(COLUMNAS_TORNEO)
      .eq('visible', true)
      .order('temporada', { ascending: false })
      .order('creado_en', { ascending: false }),
    'los torneos'
  )
  if (visibles.length === 0) return { visibles: [], todos: [] }

  const grupo = visibles[0].grupo
  const todos = sinError<TorneoFila[]>(
    await db().from('torneos').select(COLUMNAS_TORNEO).eq('grupo', grupo).order('orden'),
    'los torneos del grupo'
  )
  return { visibles: todos.filter(t => t.visible), todos }
})

// Fase inicial del grupo (orden 1): la clasificación en la liga mixta, o los
// torneos que corren en paralelo, como el Verano masculino y femenino.
// Las copas son las de orden mayor a 1.
const esFaseInicial = (t: TorneoFila) => t.orden === 1

// Nombre del torneo para títulos y pestañas, sin la temporada al final: la
// temporada se muestra una sola vez como subtítulo de la página. Solo se saca
// si lo que termina el nombre es justo torneos.temporada ("Copa de Oro 2026"
// -> "Copa de Oro"); cualquier otro nombre queda igual.
function nombreCorto(torneo: TorneoFila): string {
  const sinTemporada = torneo.nombre.replace(new RegExp(`\\s+${torneo.temporada}\\s*$`), '')
  return sinTemporada || torneo.nombre
}

// Nombre del grupo que se está mostrando ("Temporada 2026", "Verano 2027"), para
// el subtítulo de /tablas
export async function getNombreGrupoVisible(): Promise<string | null> {
  const { visibles } = await getGrupoVisible()
  return visibles[0]?.grupo ?? null
}

// Estilo dorado o plateado de las copas, por el nombre del torneo
function varianteDe(torneo: TorneoFila): TablaGrupo['variante'] {
  if (/\boro\b/i.test(torneo.nombre)) return 'oro'
  if (/\bplata\b/i.test(torneo.nombre)) return 'plata'
  return undefined
}

// --- Equipos ----------------------------------------------------------------

interface EquipoFila {
  id: number
  nombre: string
  color: string | null
  escudo_url: string | null
}

// Todos los equipos de la base con la forma que esperan los componentes.
// `grupo` es la zona en la fase inicial del grupo visible.
const getEquiposPorId = cache(async (): Promise<Map<string, Equipo>> => {
  const { visibles } = await getGrupoVisible()
  const inicial = visibles.find(esFaseInicial)

  const [equiposRes, inscripcionesRes] = await Promise.all([
    db().from('equipos').select('id, nombre, color, escudo_url').order('id'),
    inicial
      ? db().from('inscripciones').select('equipo_id, zona').eq('torneo_id', inicial.id)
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

// --- Partidos ---------------------------------------------------------------

interface PartidoFila {
  id: number
  horario: string | null
  local_id: number
  visitante_id: number | null
  sets_local: number | null
  sets_visit: number | null
  mvp: { nombre: string } | null
  fechas: { numero: number; fase: string; torneo_id: number }
}

const COLUMNAS_PARTIDO =
  'id, horario, local_id, visitante_id, sets_local, sets_visit, mvp:jugadores(nombre), fechas!inner(numero, fase, torneo_id)'

// "14:00:00" -> "14:00"
function formatearHorario(horario: string | null): string {
  return horario ? horario.slice(0, 5) : ''
}

// Partido de la base con la forma que esperan los componentes. Los libres
// (visitante_id = null) no son partidos: devuelve null y se descartan.
function aPartido(fila: PartidoFila): Partido | null {
  if (fila.visitante_id === null) return null

  const jugado = fila.sets_local !== null && fila.sets_visit !== null
  return {
    id: String(fila.id),
    fecha: fila.fechas.numero,
    dia: `Fecha ${fila.fechas.numero}`,
    hora: formatearHorario(fila.horario),
    equipoLocal: String(fila.local_id),
    equipoVisitante: String(fila.visitante_id),
    cancha: 'Cancha 1',
    setsLocal: jugado ? fila.sets_local! : undefined,
    setsVisitante: jugado ? fila.sets_visit! : undefined,
    jugado,
    mvp: jugado && fila.mvp ? fila.mvp.nombre : undefined,
  }
}

// Partidos de playoff de los torneos dados, ya sin los libres
async function getPartidosPlayoff(torneoIds: number[]): Promise<(Partido & { torneoId: number })[]> {
  if (torneoIds.length === 0) return []

  const filas = sinError<PartidoFila[]>(
    await db()
      .from('partidos')
      .select(COLUMNAS_PARTIDO)
      .eq('fechas.fase', 'playoff')
      .in('fechas.torneo_id', torneoIds)
      .order('fecha_id')
      .order('orden'),
    'los partidos de playoff'
  )

  return filas.flatMap(f => {
    const partido = aPartido(f)
    return partido ? [{ ...partido, torneoId: f.fechas.torneo_id }] : []
  })
}

// --- Posiciones ---------------------------------------------------------------
// Todo sale de v_posiciones, que ya suma los puntos con el puntaje del torneo,
// resta las sanciones (también las que viajan a las copas), resuelve el
// arrastre entre fases y ordena con todos los desempates. Acá no se calcula ni
// se reordena nada: se pide ordenado por `posicion` y solo se separa por torneo
// y zona, respetando ese orden.

interface PosicionFila {
  torneo_id: number
  zona: string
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

// Tablas de los torneos dados: una por zona, o una sola si el torneo no tiene
// zonas (zona = '-'), en el orden de los torneos recibidos
async function getTablasDeTorneos(torneos: TorneoFila[], todos: TorneoFila[]): Promise<TablaGrupo[]> {
  if (torneos.length === 0) return []

  const [filasRes, equipos] = await Promise.all([
    db()
      .from('v_posiciones')
      .select('torneo_id, zona, equipo_id, pj, pg, pp, g2, p3, descontados, pts, posicion')
      .in('torneo_id', torneos.map(t => t.id))
      .order('zona')
      .order('posicion'),
    getEquiposPorId(),
  ])
  const filas = sinError<PosicionFila[]>(filasRes, 'v_posiciones')

  return torneos.flatMap(torneo => {
    const delTorneo = filas.filter(f => f.torneo_id === torneo.id)
    const zonas = [...new Set(delTorneo.map(f => f.zona))]
    const conZonas = !(zonas.length === 1 && zonas[0] === '-')

    // El corte "pasan a Copa de Oro" solo tiene sentido si hay copas que heredan de este torneo
    const tieneCopas = todos.some(t => t.hereda_de === torneo.id)
    const corte = conZonas && tieneCopas
      ? { posicion: 4, etiqueta: 'Los 4 primeros de cada zona pasan a Copa de Oro' }
      : undefined

    return zonas.map((zona): TablaGrupo => ({
      id: conZonas ? `${torneo.id}-${zona}` : String(torneo.id),
      titulo: conZonas ? `${nombreCorto(torneo)} · Zona ${zona}` : nombreCorto(torneo),
      posiciones: delTorneo.filter(f => f.zona === zona).map(f => aPosicion(f, equipos)),
      corte,
      variante: varianteDe(torneo),
    }))
  })
}

// --- Cascada: qué se está jugando ---------------------------------------------
// Dentro del grupo visible:
//   - si algún partido de playoff de una copa ya tiene resultado -> llaves
//   - si no, si hay torneos visibles de orden > 1 -> tablas de las copas
//   - si no -> tablas de la fase inicial (una o varias, con o sin zonas)
// El salto a llaves va por "tiene resultado cargado" y no por "tiene partidos":
// si se genera el fixture del playoff de una vez, el sitio no salta al bracket
// antes de que se juegue algo.

export const getPestanasTablas = cache(async (): Promise<PestanaTablas[]> => {
  const { visibles, todos } = await getGrupoVisible()
  const iniciales = visibles.filter(esFaseInicial)
  const copas = visibles.filter(t => !esFaseInicial(t))

  const [tablasIniciales, tablasCopas, partidosPlayoff] = await Promise.all([
    getTablasDeTorneos(iniciales, todos),
    getTablasDeTorneos(copas, todos),
    getPartidosPlayoff(copas.map(c => c.id)),
  ])

  // Una llave por cada copa con algún resultado de playoff cargado
  const copasConPlayoff = copas.filter(c => partidosPlayoff.some(p => p.torneoId === c.id && p.jugado))
  const llaves = copasConPlayoff.map((copa): Llave => {
    const tabla = tablasCopas.filter(t => t.id === String(copa.id)).flatMap(t => t.posiciones)
    const impar = tabla.length % 2 === 1
    return armarLlave(
      varianteDe(copa) === 'plata' ? 'playout' : 'playoff',
      `Playoff · ${nombreCorto(copa)}`,
      `Los ${tabla.length} de la ${nombreCorto(copa)}${impar ? '. El 1° pasa directo a semis' : ''}`,
      tabla,
      partidosPlayoff.filter(p => p.torneoId === copa.id)
    )
  })

  const nivel = llaves.length > 0 ? 'llaves' : copas.length > 0 ? 'copas' : 'inicial'

  return [
    ...tablasIniciales.map(tabla => ({ id: tabla.id, titulo: tabla.titulo, enJuego: nivel === 'inicial', tabla })),
    ...tablasCopas.map(tabla => ({ id: tabla.id, titulo: tabla.titulo, enJuego: nivel === 'copas', tabla })),
    ...llaves.map((llave, i) => ({ id: `llave-${copasConPlayoff[i].id}`, titulo: llave.titulo, enJuego: true, llave })),
  ]
})
