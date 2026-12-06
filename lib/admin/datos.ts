import 'server-only'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { HorarioTorneo } from '@/lib/horarios/esquema'
import { publicUrl } from '@/lib/supabase/storage'

// Lecturas del panel. Reciben el cliente: las pantallas usan el de la sesión
// del admin (RLS decide), y la vista previa local (ver NOTAS) el anónimo, que
// alcanza para las tablas públicas.

function datos<T>(res: { data: unknown; error: unknown }, que: string): T {
  if (res.error) {
    console.error(`[panel] no se pudo leer ${que}`, res.error)
    throw res.error
  }
  return (res.data ?? []) as T
}

// --- Torneos ----------------------------------------------------------------------

export interface TorneoAdmin {
  id: number
  nombre: string
  grupo: string
  tipo: string
  temporada: number
  activo: boolean
  visible: boolean
  orden: number
  hereda_de: number | null
  pts_g20: number
  pts_g21: number
  pts_p12: number
  pts_p02: number
  categoria: string | null
  // Configuración de playoff (jsonb, SQL 13); null si el torneo no tiene
  playoff: Record<string, unknown> | null
}

export async function getTorneos(sb: SupabaseClient): Promise<TorneoAdmin[]> {
  return datos<TorneoAdmin[]>(
    await sb.from('torneos')
      .select('id, nombre, grupo, tipo, temporada, activo, visible, orden, hereda_de, pts_g20, pts_g21, pts_p12, pts_p02, categoria, playoff')
      .order('temporada', { ascending: false })
      .order('grupo')
      .order('orden'),
    'los torneos'
  )
}

// El torneo con el que arranca cada pantalla: el que se está jugando; si no
// hay, el visible más nuevo; si no, el primero.
export function torneoPorDefecto(torneos: TorneoAdmin[], pedido?: number): TorneoAdmin | undefined {
  return torneos.find(t => t.id === pedido)
    ?? torneos.find(t => t.activo)
    ?? torneos.find(t => t.visible)
    ?? torneos[0]
}

// --- Equipos ----------------------------------------------------------------------

export interface EquipoAdmin {
  id: number
  nombre: string
  color: string | null
  escudo_url: string | null
  logo: string | null // URL pública armada desde escudo_url
  activo: boolean
}

export async function getEquiposAdmin(sb: SupabaseClient): Promise<EquipoAdmin[]> {
  const filas = datos<Omit<EquipoAdmin, 'logo'>[]>(
    await sb.from('equipos').select('id, nombre, color, escudo_url, activo').order('nombre'),
    'los equipos'
  )
  return filas.map(e => ({ ...e, logo: e.escudo_url ? publicUrl(e.escudo_url) : null }))
}

// --- Carga de fecha --------------------------------------------------------------

export interface FechaAdmin {
  id: number
  numero: number
  estado: string | null
  fase: string | null
  dia: string | null
  total: number // partidos con rival (sin contar libres)
  cargados: number
}

export interface PartidoAdmin {
  id: number
  fecha_id: number
  horario: string | null
  local_id: number
  visitante_id: number | null
  sets_local: number | null
  sets_visit: number | null
  mvp_id: number | null
  link_video: string | null
  orden: number | null
}

export interface JugadorOpcion {
  id: number
  nombre: string
  apodo: string | null
}

export interface FilaTabla {
  zona: string
  equipo_id: number
  equipo: string
  pj: number
  pg: number
  pp: number
  pts: number
  descontados: number
  posicion: number
}

export interface CargaFecha {
  torneos: TorneoAdmin[]
  torneo: TorneoAdmin | null
  fechas: FechaAdmin[]
  fecha: FechaAdmin | null
  partidos: PartidoAdmin[] // de la fecha elegida, por orden
  equipos: Record<number, { nombre: string; color: string | null; logo: string | null }>
  plantel: Record<number, JugadorOpcion[]> // por equipo, en el torneo
  extras: Record<number, JugadorOpcion> // MVPs cargados que no están en el plantel del torneo
  tabla: FilaTabla[]
}

export async function getCargaFecha(sb: SupabaseClient, torneoId?: number, numero?: number): Promise<CargaFecha> {
  const torneos = await getTorneos(sb)
  const torneo = torneoPorDefecto(torneos, torneoId) ?? null
  const vacio: CargaFecha = { torneos, torneo, fechas: [], fecha: null, partidos: [], equipos: {}, plantel: {}, extras: {}, tabla: [] }
  if (!torneo) return vacio

  const [fechasRes, equipos] = await Promise.all([
    sb.from('fechas').select('id, numero, estado, fase, dia').eq('torneo_id', torneo.id).order('numero'),
    getEquiposAdmin(sb),
  ])
  const fechasFilas = datos<Omit<FechaAdmin, 'total' | 'cargados'>[]>(fechasRes, 'las fechas')
  const equiposPorId = Object.fromEntries(equipos.map(e => [e.id, { nombre: e.nombre, color: e.color, logo: e.logo }]))
  if (fechasFilas.length === 0) return { ...vacio, equipos: equiposPorId }

  const todos = datos<PartidoAdmin[]>(
    await sb.from('partidos')
      .select('id, fecha_id, horario, local_id, visitante_id, sets_local, sets_visit, mvp_id, link_video, orden')
      .in('fecha_id', fechasFilas.map(f => f.id))
      .order('orden')
      .order('id'),
    'los partidos'
  )

  const fechas: FechaAdmin[] = fechasFilas.map(f => {
    const conRival = todos.filter(p => p.fecha_id === f.id && p.visitante_id !== null)
    return { ...f, total: conRival.length, cargados: conRival.filter(p => p.sets_local !== null && p.sets_visit !== null).length }
  })

  // Por defecto, la próxima fecha con partidos sin cargar; si están todas, la última
  const fecha = fechas.find(f => f.numero === numero)
    ?? fechas.find(f => f.cargados < f.total)
    ?? fechas[fechas.length - 1]

  const partidos = todos.filter(p => p.fecha_id === fecha.id)

  const [plantelRes, tablaRes] = await Promise.all([
    sb.from('plantel')
      .select('equipo_id, jugador:jugadores(id, nombre, apodo)')
      .eq('torneo_id', torneo.id)
      .order('id'),
    sb.from('v_posiciones')
      .select('zona, equipo_id, equipo, pj, pg, pp, pts, descontados, posicion')
      .eq('torneo_id', torneo.id)
      .order('zona')
      .order('posicion'),
  ])
  const plantelFilas = datos<{ equipo_id: number; jugador: JugadorOpcion | null }[]>(plantelRes, 'el plantel')
  const plantel: Record<number, JugadorOpcion[]> = {}
  for (const p of plantelFilas) {
    if (!p.jugador) continue
    ;(plantel[p.equipo_id] ??= []).push(p.jugador)
  }

  // MVPs ya cargados de jugadores que no están en el plantel de este torneo
  // (para no perderlos del desplegable)
  const enPlantel = new Set(plantelFilas.map(p => p.jugador?.id))
  const faltan = [...new Set(partidos.map(p => p.mvp_id).filter((id): id is number => id !== null && !enPlantel.has(id)))]
  let extras: Record<number, JugadorOpcion> = {}
  if (faltan.length) {
    const filas = datos<JugadorOpcion[]>(await sb.from('jugadores').select('id, nombre, apodo').in('id', faltan), 'los jugadores')
    extras = Object.fromEntries(filas.map(j => [j.id, j]))
  }

  return {
    torneos, torneo, fechas, fecha, partidos,
    equipos: equiposPorId,
    plantel,
    extras,
    tabla: datos<FilaTabla[]>(tablaRes, 'la tabla'),
  }
}

// --- Pantalla de torneos ------------------------------------------------------------

export interface InscripcionAdmin {
  id: number
  torneo_id: number
  equipo_id: number
  zona: string
}

export interface FechaResumen {
  id: number
  torneo_id: number
  numero: number
  fase: string | null
  estado: string | null
  dia: string | null
}

export interface PartidoResumen {
  id: number
  fecha_id: number
  horario: string | null
  local_id: number
  visitante_id: number | null
  sets_local: number | null
  orden: number | null
}

export interface PalmaresAdmin {
  id: number
  torneo_id: number
  equipo_id: number
  puesto: number
}

export interface PosicionResumen {
  torneo_id: number
  zona: string
  equipo_id: number
  posicion: number
  pts: number
}

export interface PantallaTorneos {
  torneos: TorneoAdmin[]
  equipos: EquipoAdmin[]
  inscripciones: InscripcionAdmin[]
  fechas: FechaResumen[]
  partidos: PartidoResumen[]
  palmares: PalmaresAdmin[]
  posiciones: PosicionResumen[]
  horarios: HorarioTorneo[]
}

export async function getPantallaTorneos(sb: SupabaseClient): Promise<PantallaTorneos> {
  const [torneos, equipos, insc, fechas, partidos, palmares, posiciones, horarios] = await Promise.all([
    getTorneos(sb),
    getEquiposAdmin(sb),
    sb.from('inscripciones').select('id, torneo_id, equipo_id, zona').order('zona').order('id'),
    sb.from('fechas').select('id, torneo_id, numero, fase, estado, dia').order('numero'),
    sb.from('partidos').select('id, fecha_id, horario, local_id, visitante_id, sets_local, orden').order('orden').order('id'),
    sb.from('palmares').select('id, torneo_id, equipo_id, puesto').order('puesto'),
    sb.from('v_posiciones').select('torneo_id, zona, equipo_id, posicion, pts').order('zona').order('posicion'),
    sb.from('horarios_torneo').select('id, torneo_id, dia_semana, hora, lugar, frecuencia, desde_el, hasta_el, nota').order('id'),
  ])
  return {
    torneos,
    equipos,
    inscripciones: datos<InscripcionAdmin[]>(insc, 'las inscripciones'),
    fechas: datos<FechaResumen[]>(fechas, 'las fechas'),
    partidos: datos<PartidoResumen[]>(partidos, 'los partidos'),
    palmares: datos<PalmaresAdmin[]>(palmares, 'el palmarés'),
    posiciones: datos<PosicionResumen[]>(posiciones, 'las posiciones'),
    horarios: datos<HorarioTorneo[]>(horarios, 'los horarios'),
  }
}

// --- Equipos, lista de buena fe y sanciones --------------------------------------

export interface JugadorAdmin {
  id: number
  nombre: string
  apodo: string | null
  numero: number | null
  activo: boolean
  mvps: number
  sanciones: number
}

export interface PlantelFila {
  id: number
  torneo_id: number
  equipo_id: number
  zona: string
  jugador_id: number
}

export interface PantallaPlantel {
  torneos: TorneoAdmin[]
  torneo: TorneoAdmin | null
  equipos: EquipoAdmin[]
  inscripciones: InscripcionAdmin[] // del torneo elegido
  plantel: PlantelFila[] // del torneo elegido
  jugadores: JugadorAdmin[]
}

// Equipos y lista de buena fe comparten datos: el plantel es por torneo
export async function getPantallaPlantel(sb: SupabaseClient, torneoId?: number): Promise<PantallaPlantel> {
  const torneos = await getTorneos(sb)
  const torneo = torneoPorDefecto(torneos, torneoId) ?? null
  const [equipos, jugadoresRes, contadoresRes, inscRes, plantelRes] = await Promise.all([
    getEquiposAdmin(sb),
    sb.from('jugadores').select('id, nombre, apodo, numero, activo').order('nombre'),
    sb.from('v_jugadores').select('id, mvps, sanciones'),
    torneo ? sb.from('inscripciones').select('id, torneo_id, equipo_id, zona').eq('torneo_id', torneo.id) : Promise.resolve({ data: [], error: null }),
    torneo ? sb.from('plantel').select('id, torneo_id, equipo_id, zona, jugador_id').eq('torneo_id', torneo.id).order('id') : Promise.resolve({ data: [], error: null }),
  ])
  const contadores = new Map(datos<{ id: number; mvps: number; sanciones: number }[]>(contadoresRes, 'v_jugadores').map(c => [c.id, c]))
  const jugadores = datos<Omit<JugadorAdmin, 'mvps' | 'sanciones'>[]>(jugadoresRes, 'los jugadores')
    .map(j => ({ ...j, mvps: contadores.get(j.id)?.mvps ?? 0, sanciones: contadores.get(j.id)?.sanciones ?? 0 }))
  return {
    torneos, torneo, equipos, jugadores,
    inscripciones: datos<InscripcionAdmin[]>(inscRes, 'las inscripciones'),
    plantel: datos<PlantelFila[]>(plantelRes, 'el plantel'),
  }
}

export interface SancionAdmin {
  id: number
  torneo_id: number
  equipo_id: number
  jugador_id: number | null
  causa: string | null
  puntos: number | null
  fechas_susp: number | null
  creada_en: string
}

export interface PantallaSanciones extends PantallaPlantel {
  sanciones: SancionAdmin[]
}

export async function getPantallaSanciones(sb: SupabaseClient, torneoId?: number): Promise<PantallaSanciones> {
  const [base, sancionesRes] = await Promise.all([
    getPantallaPlantel(sb, torneoId),
    sb.from('sanciones').select('id, torneo_id, equipo_id, jugador_id, causa, puntos, fechas_susp, creada_en').order('creada_en', { ascending: false }),
  ])
  return { ...base, sanciones: datos<SancionAdmin[]>(sancionesRes, 'las sanciones') }
}

// --- Plata -------------------------------------------------------------------------

export interface DeudaEquipo { equipo_id: number; equipo: string; cargado: number; pagado: number; saldo: number; comprobantes_pendientes: number }
export interface ComprobanteAdmin { id: number; equipo_id: number; creado_en: string; monto: number; metodo: string | null; nota: string | null; estado: string | null; revisado_en: string | null; archivo_path: string | null; fecha_pago: string | null; motivo_rechazo: string | null }
export interface CargoAdmin { id: number; equipo_id: number; torneo_id: number | null; creado_en: string; monto: number; concepto_id: number | null; periodo: string | null; vence_el: string | null }
export interface PagoAdmin { id: number; creado_en: string; fecha: string | null; monto: number; metodo: string | null; nota: string | null; cargo_id: number | null; referencia: string | null }
export interface ConceptoAdmin { id: number; nombre: string; activo: boolean; monto_sugerido: number | null }
export interface GastoAdmin { id: number; torneo_id: number | null; fecha: string | null; monto: number; categoria: string | null; descripcion: string | null; comprobante_url: string | null }
export interface ItemInventario { id: number; item: string; cantidad: number | null; nota: string | null; estado: string | null }
export interface TokenEquipo { equipo_id: number; token: string; creado_en: string }

export interface PantallaPlata {
  torneos: TorneoAdmin[]
  equipos: EquipoAdmin[]
  deudas: DeudaEquipo[]
  comprobantes: ComprobanteAdmin[]
  cargos: CargoAdmin[]
  pagos: PagoAdmin[]
  conceptos: ConceptoAdmin[]
  gastos: GastoAdmin[]
  inventario: ItemInventario[]
  tokens: TokenEquipo[]
  datosPago: Record<string, unknown>
}

export async function getPantallaPlata(sb: SupabaseClient): Promise<PantallaPlata> {
  const [torneos, equipos, deudas, comprobantes, cargos, pagos, conceptos, gastos, inventario, tokens, datosPago] = await Promise.all([
    getTorneos(sb),
    getEquiposAdmin(sb),
    sb.from('v_deuda_equipos').select('equipo_id, equipo, cargado, pagado, saldo, comprobantes_pendientes').order('equipo'),
    sb.from('comprobantes').select('id, equipo_id, creado_en, monto, metodo, nota, estado, revisado_en, archivo_path, fecha_pago, motivo_rechazo').order('creado_en', { ascending: false }).limit(300),
    // Las cuotas anuladas no cuentan (todas las funciones de 12-etapa2.sql filtran "not anulado")
    sb.from('cargos').select('id, equipo_id, torneo_id, creado_en, monto, concepto_id, periodo, vence_el').eq('anulado', false).order('creado_en'),
    sb.from('pagos').select('id, creado_en, fecha, monto, metodo, nota, cargo_id, referencia').order('creado_en', { ascending: false }),
    sb.from('conceptos').select('id, nombre, activo, monto_sugerido').order('nombre'),
    sb.from('gastos').select('id, torneo_id, fecha, monto, categoria, descripcion, comprobante_url').order('fecha', { ascending: false }),
    sb.from('inventario').select('id, item, cantidad, nota, estado').order('item'),
    sb.from('equipo_tokens').select('equipo_id, token, creado_en'),
    sb.from('config_privada').select('valor').eq('clave', 'datos_pago').maybeSingle(),
  ])
  return {
    torneos, equipos,
    deudas: datos<DeudaEquipo[]>(deudas, 'la deuda de los equipos'),
    comprobantes: datos<ComprobanteAdmin[]>(comprobantes, 'los comprobantes'),
    cargos: datos<CargoAdmin[]>(cargos, 'los cargos'),
    pagos: datos<PagoAdmin[]>(pagos, 'los pagos'),
    conceptos: datos<ConceptoAdmin[]>(conceptos, 'los conceptos'),
    gastos: datos<GastoAdmin[]>(gastos, 'los gastos'),
    inventario: datos<ItemInventario[]>(inventario, 'el inventario'),
    tokens: datos<TokenEquipo[]>(tokens, 'los links de los equipos'),
    datosPago: ((datos<{ valor: Record<string, unknown> } | null>(datosPago, 'los datos de pago') as { valor?: Record<string, unknown> } | null)?.valor ?? {}) as Record<string, unknown>,
  }
}

// --- Sponsors, tienda, Instagram y ajustes ------------------------------------------------

export interface SponsorAdmin { id: number; nombre: string; activo: boolean; orden: number | null; nivel: string; logo_url: string | null; logo: string | null; link: string | null; texto: string | null; boton: string | null; desde: string | null; hasta: string | null }
export interface StatSponsor { sponsor_id: number; clics_total: number; clics_30d: number }
export interface PantallaSponsors { sponsors: SponsorAdmin[]; stats: StatSponsor[]; popup: { activo: boolean; frecuencia_horas: number } }

async function configDe(sb: SupabaseClient): Promise<Map<string, unknown>> {
  const filas = datos<{ clave: string; valor: unknown }[]>(await sb.from('config').select('clave, valor'), 'la configuración')
  return new Map(filas.map(f => [f.clave, f.valor]))
}

export async function getPantallaSponsors(sb: SupabaseClient): Promise<PantallaSponsors> {
  const [sponsors, stats, config] = await Promise.all([
    sb.from('sponsors').select('id, nombre, activo, orden, nivel, logo_url, link, texto, boton, desde, hasta').order('orden').order('id'),
    sb.from('v_sponsor_stats').select('sponsor_id, clics_total, clics_30d'),
    configDe(sb),
  ])
  const popup = (config.get('sponsors_popup') ?? {}) as { activo?: boolean; frecuencia_horas?: number }
  return {
    sponsors: datos<Omit<SponsorAdmin, 'logo'>[]>(sponsors, 'los sponsors').map(s => ({ ...s, logo: s.logo_url ? publicUrl(s.logo_url) : null })),
    stats: datos<StatSponsor[]>(stats, 'las estadísticas de sponsors'),
    popup: { activo: popup.activo === true, frecuencia_horas: Number(popup.frecuencia_horas) || 24 },
  }
}

export interface ProductoAdmin { id: number; nombre: string; tipo: string | null; precio: number | null; descripcion: string | null; imagen_url: string | null; imagen: string | null; talles: string | null; colores: string | null; activo: boolean; orden: number | null }
export interface PostAdmin { id: number; imagen_url: string | null; imagen: string | null; link: string | null; texto: string | null; orden: number | null; activo: boolean }
export interface PantallaTienda { productos: ProductoAdmin[]; posts: PostAdmin[]; fuenteTienda: string; fuenteInstagram: string }

export async function getPantallaTienda(sb: SupabaseClient): Promise<PantallaTienda> {
  const [productos, posts, config] = await Promise.all([
    sb.from('productos').select('id, nombre, tipo, precio, descripcion, imagen_url, talles, colores, activo, orden').order('orden').order('id'),
    sb.from('instagram').select('id, imagen_url, link, texto, orden, activo').order('orden').order('id'),
    configDe(sb),
  ])
  return {
    productos: datos<Omit<ProductoAdmin, 'imagen'>[]>(productos, 'los productos').map(p => ({ ...p, imagen: p.imagen_url ? publicUrl(p.imagen_url) : null })),
    posts: datos<Omit<PostAdmin, 'imagen'>[]>(posts, 'los posteos').map(p => ({ ...p, imagen: p.imagen_url ? publicUrl(p.imagen_url) : null })),
    fuenteTienda: String(config.get('fuente_tienda') ?? 'sheet'),
    fuenteInstagram: String(config.get('fuente_instagram') ?? 'sheet'),
  }
}

export interface AdminFila { user_id: string; nombre: string | null; rol: string; creado_en: string }
export interface PantallaAjustes { config: Record<string, unknown>; torneos: TorneoAdmin[]; admins: AdminFila[] }

export async function getPantallaAjustes(sb: SupabaseClient): Promise<PantallaAjustes> {
  const [config, torneos, admins] = await Promise.all([
    configDe(sb),
    getTorneos(sb),
    sb.from('admins').select('user_id, nombre, rol, creado_en').order('creado_en'),
  ])
  return { config: Object.fromEntries(config), torneos, admins: datos<AdminFila[]>(admins, 'quién entra al panel') }
}

// --- Playoffs (T6) ------------------------------------------------------------------

export interface PartidoPlayoffAdmin {
  id: number
  fecha_id: number
  orden: number | null
  local_id: number
  visitante_id: number | null
  sets_local: number | null
  sets_visit: number | null
}

export interface PantallaPlayoffs {
  seccionPlayoffs: boolean
  torneos: TorneoAdmin[]
  equipos: EquipoAdmin[]
  posiciones: PosicionResumen[]
  // Fechas de todos los torneos (para numerar la próxima) y partidos de las de playoff
  fechas: FechaResumen[]
  partidos: PartidoPlayoffAdmin[]
}

export async function getPantallaPlayoffs(sb: SupabaseClient): Promise<PantallaPlayoffs> {
  const [torneos, equipos, posiciones, fechas, config] = await Promise.all([
    getTorneos(sb),
    getEquiposAdmin(sb),
    sb.from('v_posiciones').select('torneo_id, zona, equipo_id, posicion, pts').order('posicion').order('zona'),
    sb.from('fechas').select('id, torneo_id, numero, fase, estado, dia').order('numero'),
    sb.from('config').select('valor').eq('clave', 'seccion_playoffs').maybeSingle(),
  ])
  const todas = datos<FechaResumen[]>(fechas, 'las fechas')
  const idsPlayoff = todas.filter(f => f.fase === 'playoff').map(f => f.id)
  const partidos = idsPlayoff.length
    ? datos<PartidoPlayoffAdmin[]>(
      await sb.from('partidos').select('id, fecha_id, orden, local_id, visitante_id, sets_local, sets_visit').in('fecha_id', idsPlayoff).order('orden').order('id'),
      'los partidos de playoff'
    )
    : []
  return {
    seccionPlayoffs: (config.data as { valor: unknown } | null)?.valor !== false,
    torneos,
    equipos,
    posiciones: datos<PosicionResumen[]>(posiciones, 'las posiciones'),
    fechas: todas,
    partidos,
  }
}
