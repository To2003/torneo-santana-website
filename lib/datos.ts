import { cache } from 'react'
import { createPublicClient } from './supabase/server'
import { publicUrl } from './supabase/storage'
import { armarLlave } from './llaves'
import { normalizarConfigPlayoff } from './fixture/playoff'
import { fechaCortaConDia, type Jornada } from './horarios/esquema'
import { normalizarTextosSitio, type TextosSitio } from './sitio'
import { resumirTemporadas, temporadaPara, temporadaQueArranca, type ConteoTorneo, type Necesita, type Temporada } from './temporadas'
import type { ConfigPopupSponsors, InstagramPost, Producto, Sponsor, Equipo, JugadorConEstadisticas, Llave, Partido, PestanaTablas, Posicion, ResumenEquipo, Sancion, TablaGrupo } from './types'

// Capa de datos del sitio público: lee de Supabase. Las páginas importan todo
// desde acá. Única excepción: Instagram y la tienda, que salen del Google
// Sheets mientras config.fuente_instagram / config.fuente_tienda valgan
// "sheet" (ver la sección "Tienda e Instagram" al final).
import { getInstagramPosts as instagramDelSheet, getProductos as productosDelSheet } from './google-sheets'

// Textos de la portada (temporada, título, descripción, fechas, dirección,
// mapa, reglas): config.sitio, editable en Ajustes → Textos del sitio. Lo que
// falte se completa con los textos de antes (lib/sitio.ts), nunca un hueco.
export async function getTextosSitio(): Promise<TextosSitio> {
  return normalizarTextosSitio(await getConfigValor<unknown>('sitio'))
}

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
  activo: boolean
  creado_en: string | null
  categoria: string | null
  // Configuración del playoff (jsonb, SQL 13). null = sin playoff
  playoff: unknown
}

const COLUMNAS_TORNEO = 'id, nombre, grupo, temporada, orden, hereda_de, visible, activo, creado_en, categoria, playoff'

interface GrupoVisible {
  // El grupo (temporada) que se muestra
  grupo: string | null
  // Los torneos visibles del grupo, por `orden`
  visibles: TorneoFila[]
  // Lo mismo (se mantiene por compatibilidad): un torneo con visible = false no
  // aparece en ninguna consulta pública, ni siquiera para calcular cortes
  todos: TorneoFila[]
}

// Todos los torneos visibles y lo que tiene cada uno (partidos, resultados,
// inscripciones), agrupados por temporada, de la más reciente a la más vieja.
// Con esto se decide qué muestra el sitio (lib/temporadas.ts).
export const getTemporadas = cache(async (): Promise<{ temporadas: Temporada[]; torneos: TorneoFila[] }> => {
  const torneos = sinError<TorneoFila[]>(
    await db().from('torneos').select(COLUMNAS_TORNEO).eq('visible', true).order('orden'),
    'los torneos'
  )
  if (torneos.length === 0) return { temporadas: [], torneos: [] }
  const ids = torneos.map(t => t.id)
  const [partidosRes, inscRes] = await Promise.all([
    db().from('partidos').select('visitante_id, sets_local, fechas!inner(torneo_id)').in('fechas.torneo_id', ids),
    db().from('inscripciones').select('torneo_id').in('torneo_id', ids),
  ])
  const partidos = sinError<{ visitante_id: number | null; sets_local: number | null; fechas: { torneo_id: number } }[]>(partidosRes, 'los partidos')
  const inscripciones = sinError<{ torneo_id: number }[]>(inscRes, 'las inscripciones')
  const conteos: ConteoTorneo[] = ids.map(id => {
    const delTorneo = partidos.filter(p => p.fechas.torneo_id === id && p.visitante_id !== null)
    return {
      torneoId: id,
      partidos: delTorneo.length,
      jugados: delTorneo.filter(p => p.sets_local !== null).length,
      inscripciones: inscripciones.filter(i => i.torneo_id === id).length,
    }
  })
  return { temporadas: resumirTemporadas(torneos, conteos), torneos }
})

// La temporada de una página: la pedida (?temporada=…) si es visible; si no,
// la que corresponde por la regla, y nunca una vacía si hay otra con datos
export async function getTemporadaDePagina(pedida?: string | null, necesita?: Necesita): Promise<string | null> {
  return temporadaPara((await getTemporadas()).temporadas, pedida, necesita)
}

// El grupo que se muestra. Sin `pedida`, el que elige la regla (lib/temporadas.ts).
const getGrupoVisible = cache(async (pedida?: string | null): Promise<GrupoVisible> => {
  const { temporadas, torneos } = await getTemporadas()
  const grupo = temporadaPara(temporadas, pedida)
  const visibles = torneos.filter(t => t.grupo === grupo)
  return { grupo, visibles, todos: visibles }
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
export async function getNombreGrupoVisible(temporada?: string | null): Promise<string | null> {
  return (await getGrupoVisible(temporada)).grupo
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

  const [equiposRes, inscripcionesRes, palmaresRes, conPalmares] = await Promise.all([
    db().from('equipos').select('id, nombre, color, escudo_url').order('id'),
    inicial
      ? db().from('inscripciones').select('equipo_id, zona').eq('torneo_id', inicial.id)
      : Promise.resolve({ data: [], error: null }),
    // Solo títulos de torneos visibles (un torneo oculto no aparece en ningún lado)
    db().from('palmares').select('equipo_id, torneo:torneos!inner(nombre, visible)').eq('puesto', 1).eq('torneo.visible', true),
    seccionVisible('palmares'),
  ])
  const equipos = sinError<EquipoFila[]>(equiposRes, 'los equipos')
  // Títulos de cada equipo (una estrella por título en tablas y fichas)
  const titulosPorEquipo = new Map<number, string[]>()
  if (conPalmares) {
    for (const p of sinError<{ equipo_id: number; torneo: { nombre: string } | null }[]>(palmaresRes, 'el palmarés')) {
      if (!p.torneo) continue
      titulosPorEquipo.set(p.equipo_id, [...(titulosPorEquipo.get(p.equipo_id) ?? []), `Campeón ${p.torneo.nombre}`])
    }
  }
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
        titulos: titulosPorEquipo.get(e.id) ?? [],
      }]
    })
  )
})

// Inscripciones de los torneos visibles del grupo
const getInscripcionesDelGrupo = cache(async (temporada?: string | null): Promise<{ torneo_id: number; equipo_id: number; zona: string }[]> => {
  const { visibles } = await getGrupoVisible(temporada)
  if (visibles.length === 0) return []
  return sinError(
    await db().from('inscripciones').select('torneo_id, equipo_id, zona').in('torneo_id', visibles.map(t => t.id)),
    'las inscripciones'
  )
})

// Equipos que juegan en el grupo visible (inscriptos en alguno de sus torneos),
// por id, que es el orden en que se cargaron
export async function getEquipos(temporada?: string | null): Promise<Equipo[]> {
  const [porId, inscripciones] = await Promise.all([getEquiposPorId(), getInscripcionesDelGrupo(temporada)])
  const inscriptos = new Set(inscripciones.map(i => String(i.equipo_id)))
  return [...porId.values()].filter(e => inscriptos.has(e.id))
}

// Cualquier equipo inscripto en algún torneo visible (de cualquier temporada)
export async function getEquipoBySlug(slug: string): Promise<Equipo | null> {
  const [porId, { torneos }] = await Promise.all([getEquiposPorId(), getTemporadas()])
  const equipo = [...porId.values()].find(e => e.slug === slug)
  if (!equipo || torneos.length === 0) return null
  const { data } = await db().from('inscripciones').select('torneo_id').eq('equipo_id', Number(equipo.id)).in('torneo_id', torneos.map(t => t.id)).limit(1)
  return data && data.length ? equipo : null
}

// El torneo que representa al equipo en su página: en la temporada visible más
// reciente donde esté inscripto (y tenga datos), el de mayor orden (hoy su
// copa). No se usa `activo`: con la temporada terminada ningún torneo lo está.
const getTorneoDelEquipo = cache(async (equipoId: string): Promise<TorneoFila | null> => {
  const { temporadas, torneos } = await getTemporadas()
  if (torneos.length === 0) return null
  const filas = sinError<{ torneo_id: number }[]>(
    await db().from('inscripciones').select('torneo_id').eq('equipo_id', Number(equipoId)).in('torneo_id', torneos.map(t => t.id)),
    'las inscripciones del equipo'
  )
  const suyos = new Set(filas.map(f => f.torneo_id))
  for (const t of temporadas) {
    const candidatos = torneos.filter(x => x.grupo === t.grupo && suyos.has(x.id))
    if (candidatos.length) return candidatos.sort((a, b) => b.orden - a.orden)[0]
  }
  return null
})

// La temporada en la que se muestra un equipo (la de su torneo)
export async function getTemporadaDelEquipo(equipoId: string): Promise<string | null> {
  return (await getTorneoDelEquipo(equipoId))?.grupo ?? null
}

// --- Partidos ---------------------------------------------------------------

interface PartidoFila {
  id: number
  horario: string | null
  local_id: number
  visitante_id: number | null
  sets_local: number | null
  sets_visit: number | null
  orden: number | null
  link_video: string | null
  mvp: { nombre: string } | null
  fechas: { numero: number; fase: string; torneo_id: number; dia: string | null }
}

const COLUMNAS_PARTIDO =
  'id, horario, local_id, visitante_id, sets_local, sets_visit, orden, link_video, mvp:jugadores(nombre), fechas!inner(numero, fase, torneo_id, dia)'

// Partido con el torneo y la fase de su fecha, para filtrar sin volver a consultar
type PartidoDelGrupo = Partido & { torneoId: number; fase: string }

// "14:00:00" -> "14:00 hs", como se escribía en el Sheet y muestra el sitio hoy
function formatearHorario(horario: string | null): string {
  return horario ? `${horario.slice(0, 5)} hs` : ''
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

// Todas las filas de partidos de los torneos visibles del grupo (todas las
// fases, libres incluidos), por número de fecha y orden dentro de la fecha.
// Ordenar partidos por fecha es solo presentación: no toca posiciones.
const getFilasPartidosDelGrupo = cache(async (temporada?: string | null): Promise<PartidoFila[]> => {
  const { visibles } = await getGrupoVisible(temporada)
  if (visibles.length === 0) return []

  const filas = sinError<PartidoFila[]>(
    await db()
      .from('partidos')
      .select(COLUMNAS_PARTIDO)
      .in('fechas.torneo_id', visibles.map(t => t.id)),
    'los partidos'
  )
  return filas.sort((a, b) => a.fechas.numero - b.fechas.numero || (a.orden ?? 0) - (b.orden ?? 0) || a.id - b.id)
})

// Los partidos de verdad (sin libres) con la forma de los componentes
const getPartidosDelGrupo = cache(async (temporada?: string | null): Promise<PartidoDelGrupo[]> => {
  return (await getFilasPartidosDelGrupo(temporada)).flatMap(f => {
    const partido = aPartido(f)
    return partido ? [{ ...partido, torneoId: f.fechas.torneo_id, fase: f.fechas.fase }] : []
  })
})

// Los partidos del equipo en la temporada de su página
export async function getPartidosEquipo(equipoId: string): Promise<Partido[]> {
  const partidos = await getPartidosDelGrupo(await getTemporadaDelEquipo(equipoId))
  return partidos.filter(p => p.equipoLocal === equipoId || p.equipoVisitante === equipoId)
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

export const getPestanasTablas = cache(async (temporada?: string | null): Promise<PestanaTablas[]> => {
  const { visibles, todos } = await getGrupoVisible(temporada)
  const iniciales = visibles.filter(esFaseInicial)
  const copas = visibles.filter(t => !esFaseInicial(t))

  const [tablasIniciales, tablasCopas, partidos] = await Promise.all([
    getTablasDeTorneos(iniciales, todos),
    getTablasDeTorneos(copas, todos),
    getPartidosDelGrupo(temporada),
  ])
  const partidosPlayoff = partidos.filter(p => p.fase === 'playoff')

  // Una llave por cada copa con playoff activo (torneos.playoff.activo) y algún
  // resultado de playoff cargado. Si el interruptor general está apagado
  // (config.seccion_playoffs, pantalla Playoffs del panel), no se muestra ninguna.
  const conPlayoffs = await seccionVisible('playoffs')
  const copasConPlayoff = conPlayoffs
    ? copas.filter(c => normalizarConfigPlayoff(c.playoff)?.activo && partidosPlayoff.some(p => p.torneoId === c.id && p.jugado))
    : []
  const todasLasTablas = [...tablasIniciales, ...tablasCopas]
  const llaves = copasConPlayoff.map((copa): Llave => {
    const cfg = normalizarConfigPlayoff(copa.playoff)!
    // La siembra: las posiciones del torneo que dice la configuración (por
    // defecto, la copa misma), tal cual vienen de v_posiciones, hasta "clasifican"
    const deSiembra = todasLasTablas.filter(t => t.id === String(cfg.siembra_de ?? copa.id) || t.id.startsWith(`${cfg.siembra_de ?? copa.id}-`))
    const intercalada = deSiembra.length > 1
      ? deSiembra.flatMap(t => t.posiciones).sort((a, b) => a.posicion - b.posicion)
      : deSiembra.flatMap(t => t.posiciones)
    const tabla = intercalada.slice(0, cfg.clasifican ?? undefined).map((p, i) => ({ ...p, posicion: i + 1 }))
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

  // Agrupadas por torneo, en el orden del grupo: primero sus tablas (una por
  // zona) y después su llave. El selector de /tablas las muestra en dos niveles.
  const pestanas: PestanaTablas[] = []
  for (const torneo of [...iniciales, ...copas]) {
    const esInicial = iniciales.includes(torneo)
    const tablas = (esInicial ? tablasIniciales : tablasCopas).filter(t => t.id === String(torneo.id) || t.id.startsWith(`${torneo.id}-`))
    const iLlave = copasConPlayoff.indexOf(torneo)
    const padre = todos.find(t => t.id === torneo.hereda_de)
    const base = {
      grupoId: String(torneo.id),
      grupoTitulo: nombreCorto(torneo),
      nota: padre ? `Suma los puntos de ${nombreCorto(padre)} entre equipos de la copa` : undefined,
    }
    for (const tabla of tablas) {
      const zona = tabla.titulo.match(/Zona (.+)$/)?.[1]
      pestanas.push({
        ...base, id: tabla.id, titulo: tabla.titulo, tabla,
        subTitulo: tablas.length > 1 && zona ? `Zona ${zona}` : 'Tabla',
        enJuego: nivel === (esInicial ? 'inicial' : 'copas'),
      })
    }
    if (iLlave >= 0) {
      pestanas.push({ ...base, id: `llave-${torneo.id}`, titulo: llaves[iLlave].titulo, llave: llaves[iLlave], subTitulo: 'Llaves', enJuego: true })
    }
  }
  return pestanas
})

// --- Página de equipo ---------------------------------------------------------
// El encabezado y el plantel salen del mismo torneo: el visible de mayor orden
// donde el equipo esté inscripto (ver getTorneoDelEquipo).

// Números del encabezado: la fila del equipo en v_posiciones de su torneo (con
// arrastre y sanciones ya aplicados). No se suman puntos entre fases.
export async function getResumenEquipo(equipoId: string): Promise<ResumenEquipo | null> {
  const torneo = await getTorneoDelEquipo(equipoId)
  if (!torneo) return null

  const fila = sinError<Pick<PosicionFila, 'pj' | 'pg' | 'pp' | 'pts'> | null>(
    await db()
      .from('v_posiciones')
      .select('pj, pg, pp, pts')
      .eq('torneo_id', torneo.id)
      .eq('equipo_id', Number(equipoId))
      .maybeSingle(),
    'la posición del equipo'
  )
  return fila ? { torneo: torneo.nombre, pj: fila.pj, pg: fila.pg, pp: fila.pp, pts: fila.pts } : null
}

interface PlantelFila {
  jugador_id: number
  jugador: { nombre: string; apodo: string | null }
}

// Lista de buena fe del equipo en su torneo, con los MVPs y sanciones de cada
// jugador (de v_jugadores), en el orden en que se cargó
export async function getPlantelConEstadisticas(equipo: Equipo): Promise<JugadorConEstadisticas[]> {
  const torneo = await getTorneoDelEquipo(equipo.id)
  if (!torneo) return []

  const plantel = sinError<PlantelFila[]>(
    await db()
      .from('plantel')
      .select('jugador_id, jugador:jugadores(nombre, apodo)')
      .eq('torneo_id', torneo.id)
      .eq('equipo_id', Number(equipo.id))
      .order('id'),
    'el plantel'
  )
  if (plantel.length === 0) return []

  const contadores = sinError<{ id: number; mvps: number; sanciones: number }[]>(
    await db().from('v_jugadores').select('id, mvps, sanciones').in('id', plantel.map(p => p.jugador_id)),
    'v_jugadores'
  )
  const porJugador = new Map(contadores.map(c => [c.id, c]))

  return plantel.map(p => ({
    nombre: p.jugador.nombre,
    apodo: p.jugador.apodo ?? undefined,
    mvps: porJugador.get(p.jugador_id)?.mvps ?? 0,
    sanciones: porJugador.get(p.jugador_id)?.sanciones ?? 0,
  }))
}

// --- Config (interruptores y valores públicos) --------------------------------

// Toda la tabla config de una vez: son pocas filas y varias páginas la usan
const getConfigPublica = cache(async (): Promise<Map<string, unknown>> => {
  const filas = sinError<{ clave: string; valor: unknown }[]>(
    await db().from('config').select('clave, valor'),
    'la configuración'
  )
  return new Map(filas.map(f => [f.clave, f.valor]))
})

export async function getConfigValor<T>(clave: string): Promise<T | undefined> {
  return (await getConfigPublica()).get(clave) as T | undefined
}

// Interruptor de una sección del sitio (config.seccion_*). Si la clave no
// existe, la sección se muestra.
export async function seccionVisible(seccion: string): Promise<boolean> {
  return (await getConfigValor<boolean>(`seccion_${seccion}`)) !== false
}

// La tienda abierta o cerrada sale de config.seccion_tienda (si falta, abierta)
export async function getEstadoTienda(): Promise<boolean> {
  return seccionVisible('tienda')
}

// --- Sanciones ------------------------------------------------------------------

interface SancionFila {
  id: number
  equipo_id: number
  causa: string | null
  puntos: number | null
  fechas_susp: number | null
  equipo: { nombre: string } | null
  jugador: { nombre: string } | null
}

// Sanciones de los torneos visibles del grupo, la más nueva primero. Como hacía
// el Sheet, se omiten las que no tienen efecto (sin puntos ni fechas).
export async function getSanciones(temporada?: string | null): Promise<Sancion[]> {
  const { visibles } = await getGrupoVisible(temporada)
  if (visibles.length === 0) return []

  const filas = sinError<SancionFila[]>(
    await db()
      .from('sanciones')
      .select('id, equipo_id, causa, puntos, fechas_susp, equipo:equipos(nombre), jugador:jugadores(nombre)')
      .in('torneo_id', visibles.map(t => t.id))
      .order('creada_en', { ascending: false }),
    'las sanciones'
  )

  return filas
    .filter(s => (s.puntos ?? 0) > 0 || (s.fechas_susp ?? 0) > 0)
    .map(s => ({
      id: String(s.id),
      equipoNombre: s.equipo?.nombre ?? '',
      equipoId: String(s.equipo_id),
      causa: s.causa ?? '',
      puntos: s.puntos ?? 0,
      jugador: s.jugador?.nombre,
      fechasSuspension: s.fechas_susp ?? 0,
    }))
}

// --- Sponsors ------------------------------------------------------------------------

// Sponsors activos y vigentes (v_sponsors_activos ya filtra por activo y fechas),
// por orden de aparición
export const getSponsorsActivos = cache(async (): Promise<Sponsor[]> => {
  const filas = sinError<{ id: number; nombre: string; nivel: string; logo_url: string | null; link: string | null; texto: string | null; boton: string | null }[]>(
    await db().from('v_sponsors_activos').select('id, nombre, nivel, logo_url, link, texto, boton, orden').order('orden'),
    'los sponsors'
  )
  return filas
    .filter(f => f.nivel === 'vip' || f.nivel === 'banner' || f.nivel === 'tira')
    .map(f => ({
      id: f.id,
      nombre: f.nombre,
      nivel: f.nivel as Sponsor['nivel'],
      logo: f.logo_url ? publicUrl(f.logo_url) : undefined,
      link: f.link ?? undefined,
      texto: f.texto ?? undefined,
      boton: f.boton ?? undefined,
    }))
})

export async function getConfigPopupSponsors(): Promise<ConfigPopupSponsors> {
  const v = await getConfigValor<Partial<ConfigPopupSponsors>>('sponsors_popup')
  return { activo: v?.activo === true, frecuencia_horas: Number(v?.frecuencia_horas) > 0 ? Number(v?.frecuencia_horas) : 24 }
}

// --- Tienda e Instagram ------------------------------------------------------------------
// De dónde salen lo decide config.fuente_tienda / config.fuente_instagram:
// "sheet" (como siempre) o "db" (lo que se carga en el panel). Lo cambia Toto
// cuando verifique los datos de la base.

// "S, M, L y XL" -> ["S","M","L","XL"]; "-" o vacío -> []
function opciones(valor: string | null): string[] {
  const limpio = (valor ?? '').trim()
  if (!limpio || limpio === '-') return []
  return limpio.split(/,|\s+y\s+/i).map(v => v.trim()).filter(v => v && v !== '-')
}

export async function getProductos(): Promise<Producto[]> {
  if ((await getConfigValor<string>('fuente_tienda')) !== 'db') return productosDelSheet()
  const filas = sinError<{ id: number; nombre: string; tipo: string | null; precio: number | null; descripcion: string | null; imagen_url: string | null; talles: string | null; colores: string | null }[]>(
    await db().from('productos').select('id, nombre, tipo, precio, descripcion, imagen_url, talles, colores').eq('activo', true).order('orden').order('id'),
    'los productos'
  )
  return filas.map(f => ({
    id: String(f.id),
    nombre: f.nombre,
    tipo: f.tipo ?? '',
    precio: Number(f.precio ?? 0),
    descripcion: f.descripcion ?? '',
    imagen: f.imagen_url ? publicUrl(f.imagen_url) : undefined,
    talles: opciones(f.talles),
    colores: opciones(f.colores),
  }))
}

export async function getInstagramPosts(): Promise<InstagramPost[]> {
  if ((await getConfigValor<string>('fuente_instagram')) !== 'db') return instagramDelSheet()
  const filas = sinError<{ id: number; imagen_url: string | null; link: string | null; texto: string | null }[]>(
    await db().from('instagram').select('id, imagen_url, link, texto').eq('activo', true).order('orden').order('id'),
    'los posteos de Instagram'
  )
  return filas
    .filter(f => f.imagen_url)
    .map(f => ({ id: String(f.id), imagen: publicUrl(f.imagen_url!), link: f.link || 'https://instagram.com', texto: f.texto ?? undefined }))
}

// --- Próximas jornadas (T5) -------------------------------------------------------------
// Los próximos días de juego de todos los torneos, según sus horarios
// (horarios_torneo). Las calcula la base: proximas_jornadas(p_cuantas).

export async function getProximasJornadas(cuantas = 4): Promise<Jornada[]> {
  const { data, error } = await db().rpc('proximas_jornadas', { p_cuantas: cuantas })
  // Si la función falla, el bloque simplemente no aparece: nunca rompe la portada
  if (error) { console.error('[datos] proximas_jornadas:', error.message); return [] }
  return ((data ?? []) as Jornada[]).map(j => ({ ...j, dia: String(j.dia).slice(0, 10) }))
}

// --- Resumen de la portada ------------------------------------------------------------
// Próxima fecha, líderes (o campeones si la temporada terminó) y últimos
// resultados. No calcula posiciones: los líderes son el 1° de cada tabla en
// juego, tal como viene de v_posiciones.

export interface ResumenPortada {
  grupo: string | null
  proxima: { numero: number; partidos: number; hora?: string } | null
  horario: { dia?: string; desde?: string; lugar?: string }
  lideres: { titulo: string; equipo: Equipo; pts: number }[]
  campeones: { torneo: string; equipo: Equipo }[]
  ultimos: { fecha: number; partidos: { id: string; local: Equipo; visitante: Equipo; sl: number; sv: number; mvp?: string }[] } | null
  // Los partidos de la próxima fecha (para la portada si todavía no hay resultados)
  proximos: { fecha: number; partidos: { id: string; local: Equipo; visitante: Equipo; hora?: string }[] } | null
  cifras: { partidos: number; equipos: number; fechas: number }
}

export const getResumenPortada = cache(async (temporada?: string | null): Promise<ResumenPortada> => {
  const [{ visibles }, partidos, pestanas, equipos, horario] = await Promise.all([
    getGrupoVisible(temporada),
    getPartidosDelGrupo(temporada),
    getPestanasTablas(temporada),
    getEquiposPorId(),
    getConfigValor<ResumenPortada['horario']>('horarios_fecha'),
  ])

  const pendientes = partidos.filter(p => !p.jugado)
  const proximaNumero = pendientes.length ? Math.min(...pendientes.map(p => p.fecha)) : null
  const deLaProxima = pendientes.filter(p => p.fecha === proximaNumero)
  const horas = deLaProxima.map(p => p.hora).filter(Boolean).sort()

  const jugados = partidos.filter(p => p.jugado)
  const ultimaFecha = jugados.length ? Math.max(...jugados.map(p => p.fecha)) : null

  // Líderes: el 1° de cada tabla en juego. Si no hay ninguna en juego (por
  // ejemplo, la temporada terminó en las llaves), el 1° de cada tabla del
  // último torneo visible (T8: nunca una tarjeta vacía)
  const conTabla = pestanas.filter(p => p.tabla && p.tabla.posiciones.length)
  const enJuego = conTabla.filter(p => p.enJuego)
  const ultimoGrupo = conTabla[conTabla.length - 1]?.grupoId
  const lideres = (enJuego.length ? enJuego : conTabla.filter(p => p.grupoId === ultimoGrupo))
    .map(p => ({ titulo: p.titulo, equipo: p.tabla!.posiciones[0].equipo, pts: p.tabla!.posiciones[0].pts }))

  let campeones: ResumenPortada['campeones'] = []
  if (visibles.length) {
    const filas = sinError<{ equipo_id: number; torneo_id: number }[]>(
      await db().from('palmares').select('equipo_id, torneo_id').eq('puesto', 1).in('torneo_id', visibles.map(t => t.id)),
      'el palmarés'
    )
    campeones = filas
      .map(f => ({ torneo: visibles.find(t => t.id === f.torneo_id)!, equipo: equipos.get(String(f.equipo_id)) }))
      .filter((c): c is { torneo: TorneoFila; equipo: Equipo } => !!c.torneo && !!c.equipo)
      .sort((a, b) => a.torneo.orden - b.torneo.orden)
      .map(c => ({ torneo: nombreCorto(c.torneo), equipo: c.equipo }))
  }

  return {
    grupo: visibles[0]?.grupo ?? null,
    proxima: proximaNumero === null ? null : { numero: proximaNumero, partidos: deLaProxima.length, hora: horas[0] },
    horario: horario ?? {},
    lideres,
    campeones,
    ultimos: ultimaFecha === null ? null : {
      fecha: ultimaFecha,
      partidos: jugados.filter(p => p.fecha === ultimaFecha).flatMap(p => {
        const local = equipos.get(p.equipoLocal)
        const visitante = equipos.get(p.equipoVisitante)
        return local && visitante ? [{ id: p.id, local, visitante, sl: p.setsLocal ?? 0, sv: p.setsVisitante ?? 0, mvp: p.mvp }] : []
      }),
    },
    proximos: proximaNumero === null ? null : {
      fecha: proximaNumero,
      partidos: deLaProxima.flatMap(p => {
        const local = equipos.get(p.equipoLocal)
        const visitante = equipos.get(p.equipoVisitante)
        return local && visitante ? [{ id: p.id, local, visitante, hora: p.hora || undefined }] : []
      }),
    },
    cifras: {
      partidos: jugados.length,
      equipos: new Set(partidos.flatMap(p => [p.equipoLocal, p.equipoVisitante])).size,
      fechas: new Set(jugados.map(p => p.fecha)).size,
    },
  }
})

// --- Cinta de resultados (arriba de todo) -------------------------------------------
// Los resultados de la última fecha jugada; si no hay, las próximas jornadas;
// si tampoco hay, la cinta no aparece.

export interface DatosCinta {
  etiqueta: string
  items: { id: string; local: string; visitante: string; marcador?: string; texto?: string }[]
}

export async function getCinta(): Promise<DatosCinta | null> {
  const resumen = await getResumenPortada()
  if (resumen.ultimos?.partidos.length) {
    return {
      etiqueta: `Final · Fecha ${resumen.ultimos.fecha}`,
      items: resumen.ultimos.partidos.map(p => ({ id: p.id, local: p.local.nombre, visitante: p.visitante.nombre, marcador: `${p.sl}–${p.sv}` })),
    }
  }
  const jornadas = await getProximasJornadas(6)
  if (jornadas.length) {
    return {
      etiqueta: 'Próximas jornadas',
      items: jornadas.map((j, i) => ({
        id: `j${i}`, local: fechaCortaConDia(j.dia), visitante: j.torneo ?? '',
        texto: [j.hora ? `desde ${j.hora}` : null, j.fecha_numero ? `fecha ${j.fecha_numero}` : null].filter(Boolean).join(' · '),
      })),
    }
  }
  return null
}

// --- Fixture (página /fixture) -----------------------------------------------------
// Las fechas del grupo visible con sus partidos (con el torneo de cada uno, para
// filtrar), el que queda libre y el video. Ordenar por número de fecha es solo
// presentación.

export interface FechaDelFixture {
  numero: number
  dia: string | null // "2027-01-16" (fechas.dia), si está cargado
  linkVideo?: string
  partidos: (Partido & { torneoId: number; fase: string })[]
  libres: { torneoId: number; equipo: Equipo }[]
}

export async function getFixture(temporada?: string | null): Promise<{ fechas: FechaDelFixture[]; torneos: { id: string; titulo: string }[] }> {
  const [filas, equipos, { visibles }] = await Promise.all([getFilasPartidosDelGrupo(temporada), getEquiposPorId(), getGrupoVisible(temporada)])
  const porNumero = new Map<number, FechaDelFixture>()
  for (const f of filas) {
    const n = f.fechas.numero
    if (!porNumero.has(n)) porNumero.set(n, { numero: n, dia: f.fechas.dia ?? null, partidos: [], libres: [] })
    const fecha = porNumero.get(n)!
    if (!fecha.dia && f.fechas.dia) fecha.dia = f.fechas.dia
    if (!fecha.linkVideo && f.link_video?.trim()) fecha.linkVideo = f.link_video.trim()
    const partido = aPartido(f)
    if (partido) fecha.partidos.push({ ...partido, torneoId: f.fechas.torneo_id, fase: f.fechas.fase })
    else {
      const equipo = equipos.get(String(f.local_id))
      if (equipo) fecha.libres.push({ torneoId: f.fechas.torneo_id, equipo })
    }
  }
  const usados = new Set(filas.map(f => f.fechas.torneo_id))
  return {
    fechas: [...porNumero.values()].sort((a, b) => a.numero - b.numero),
    torneos: visibles.filter(t => usados.has(t.id)).map(t => ({ id: String(t.id), titulo: nombreCorto(t) })),
  }
}

// --- Temporada que arranca ("Arranca el <fecha>") -----------------------------------
// La más reciente que todavía no tiene partidos (la en juego si recién tiene
// inscriptos, o una nueva publicada vacía). Para la portada, y para el aviso
// del selector de temporada.

export interface Arranque {
  grupo: string
  fecha: string | null // "2027-01-09": la primera jornada según sus horarios
  jornadas: Jornada[] // las próximas, de sus torneos
  equipos: Equipo[] // inscriptos hasta ahora
}

export async function getArranque(grupo?: string | null): Promise<Arranque | null> {
  const { temporadas, torneos } = await getTemporadas()
  const t = grupo ? temporadas.find(x => x.grupo === grupo) : temporadaQueArranca(temporadas)
  if (!t) return null
  const ids = new Set(torneos.filter(x => x.grupo === t.grupo).map(x => x.id))
  const hoy = new Date().toISOString().slice(0, 10)
  const hasta = new Date(Date.now() + 365 * 86400000).toISOString().slice(0, 10)
  const [{ data, error }, equipos] = await Promise.all([
    db().rpc('jornadas_entre', { p_desde: hoy, p_hasta: hasta }),
    getEquipos(t.grupo),
  ])
  if (error) console.error('[datos] jornadas_entre:', error.message)
  const jornadas = ((data ?? []) as Jornada[])
    .filter(j => j.torneo_id !== null && ids.has(j.torneo_id))
    .map(j => ({ ...j, dia: String(j.dia).slice(0, 10) }))
  return { grupo: t.grupo, fecha: jornadas[0]?.dia ?? null, jornadas: jornadas.slice(0, 4), equipos }
}

// Lista para el selector de temporada: cada temporada visible y, si todavía no
// tiene partidos, la fecha de su primera jornada (para "Arranca el …")
export interface OpcionTemporada { grupo: string; partidos: number; inscripciones: number; arranca: string | null }

export const getOpcionesTemporada = cache(async (): Promise<OpcionTemporada[]> => {
  const { temporadas, torneos } = await getTemporadas()
  let jornadas: Jornada[] = []
  if (temporadas.some(t => t.partidos === 0)) {
    const hoy = new Date().toISOString().slice(0, 10)
    const hasta = new Date(Date.now() + 365 * 86400000).toISOString().slice(0, 10)
    const { data } = await db().rpc('jornadas_entre', { p_desde: hoy, p_hasta: hasta })
    jornadas = (data ?? []) as Jornada[]
  }
  return temporadas.map(t => {
    const ids = new Set(torneos.filter(x => x.grupo === t.grupo).map(x => x.id))
    const primera = t.partidos === 0 ? jornadas.find(j => j.torneo_id !== null && ids.has(j.torneo_id)) : undefined
    return { grupo: t.grupo, partidos: t.partidos, inscripciones: t.inscripciones, arranca: primera ? String(primera.dia).slice(0, 10) : null }
  })
})
