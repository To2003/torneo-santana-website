// Tipos para el Torneo de Voley

export interface Equipo {
  id: string
  nombre: string
  slug: string
  colorPrimario: string
  jugadores: string[]
  instagram?: string
  whatsapp?: string
  grupo: '1' | '2'
  playoff: boolean
  logo?: string
  // Títulos ganados (palmares, puesto 1), por ejemplo "Campeón Copa de Oro 2026".
  // Vacío si config.seccion_palmares está apagada.
  titulos?: string[]
}

// Sponsor activo (de v_sponsors_activos, ya filtrado por activo y vigencia)
export interface Sponsor {
  id: number
  nombre: string
  nivel: 'vip' | 'banner' | 'tira'
  logo?: string // URL pública armada desde logo_url
  link?: string
  texto?: string
  boton?: string // texto del botón de la tarjeta (vacío = "Visitar")
}

export interface ConfigPopupSponsors {
  activo: boolean
  frecuencia_horas: number
}

export interface Partido {
  id: string
  fecha: number // Número de fecha (1, 2, 3...)
  dia: string // "Sábado 19 Octubre"
  hora: string // "14:00"
  equipoLocal: string // ID del equipo
  equipoVisitante: string // ID del equipo
  cancha: string
  setsLocal?: number
  setsVisitante?: number
  puntosLocal?: number[]
  puntosVisitante?: number[]
  jugado: boolean
  mvp?: string
}

export interface Posicion {
  equipo: Equipo
  posicion: number
  pj: number // Partidos jugados
  pg: number // Partidos ganados
  pp: number // Partidos perdidos
  g2: number // Bonus ganados en 2 sets
  p3: number // Bonus perdidos en 3 sets
  pts: number // Puntos totales (ya con sanciones descontadas)
  puntosDescontados: number // Suma de puntos restados por sanciones
}

export interface ConfiguracionTorneo {
  nombre: string
  descripcion: string
  reglas: string[]
  ubicacion: string
  googleMapsUrl?: string
  fechaInicio?: string
  fechaFin?: string
}

export interface FechaFixture {
  numero: number
  dia: string
  partidos: Partido[]
}

export interface HabilitacionTorneos {
  copaDeOro: boolean
  playoff: boolean
}

export interface InstagramPost {
  id: string
  imagen: string
  link: string
  texto?: string
}

export interface Sancion {
  id: string
  equipoNombre: string // nombre a mostrar (el del equipo matcheado, o el crudo de la hoja si no matcheó)
  equipoId?: string // id del equipo si se pudo matchear
  causa: string
  puntos: number // 0 si la sanción no descuenta puntos
  jugador?: string // vacío si la sanción es al equipo entero
  fechasSuspension: number // 0 si no hay suspensión
}

export interface JugadorBuenaFe {
  id: string
  nombre: string
  apodo?: string
  equipoId?: string // id del equipo si se pudo matchear
  equipoNombre: string // nombre a mostrar (el matcheado, o el crudo de la hoja si no matcheó)
}

export interface JugadorConEstadisticas {
  nombre: string
  apodo?: string
  mvps: number
  sanciones: number
}

// Encabezado de la página de un equipo: su fila en la tabla de un torneo
export interface ResumenEquipo {
  torneo: string // nombre del torneo del que salen los números
  pj: number
  pg: number
  pp: number
  pts: number
}

export interface Producto {
  id: string
  nombre: string
  tipo: string
  precio: number
  descripcion: string
  imagen?: string
  talles: string[]
  colores: string[]
}

export interface ItemCarrito {
  id: string // productoId + talle + color: clave única de esa combinación
  productoId: string
  nombre: string
  precio: number
  imagen?: string
  talle?: string
  color?: string
  cantidad: number
}

// ---- Llaves de Playoff (Copa de Oro) y Playout (Copa de Plata) ----

export interface ParticipanteCruce {
  equipo?: Equipo // undefined mientras no se sepa quién juega
  semilla?: number // puesto con el que terminó la Copa
  libre: boolean // no hay rival: el otro lado pasa directo
  origen: string // de dónde sale este lado, ej. "Ganador de 1° vs 8°"
  sets?: number
}

export interface CruceLlave {
  id: string
  titulo: string // "1° vs 8°", "Semifinal", "Final", "5° puesto"...
  local: ParticipanteCruce
  visitante: ParticipanteCruce
  partido?: Partido // el partido cargado en la hoja "Partidos", si ya existe
  ganadorId?: string
}

export interface RondaLlave {
  nombre: string
  cruces: CruceLlave[]
}

// ---- Tablas del grupo de torneos visible (zonas, copas y llaves) ----

// Una tabla de posiciones lista para mostrar: una por zona, o una sola si el
// torneo no tiene zonas
export interface TablaGrupo {
  id: string
  titulo: string
  posiciones: Posicion[]
  corte?: { posicion: number; etiqueta: string }
  variante?: 'oro' | 'plata'
}

// Una pestaña de /tablas: una tabla o una llave. `enJuego` marca las del nivel
// que se está jugando (clasificación, copas o llaves)
export interface PestanaTablas {
  id: string
  titulo: string
  enJuego: boolean
  // Selector de dos niveles (T4): el torneo o fase (primer nivel) y, adentro,
  // la zona o "Tabla" / "Llaves" (segundo nivel)
  grupoId: string
  grupoTitulo: string
  subTitulo: string
  // Aclaración del torneo ("Suma los puntos de la clasificación…")
  nota?: string
  tabla?: TablaGrupo
  llave?: Llave
}

export interface Llave {
  // 'playoff' se muestra dorada y 'playout' plateada (ver LlaveView)
  id: 'playoff' | 'playout'
  titulo: string
  descripcion: string
  rondas: RondaLlave[] // camino al título: cuartos, semis, final
  puestos: RondaLlave[] // los que pierden siguen jugando por el mejor puesto posible
  clasificacion: { puesto: number; equipo: Equipo }[]
}
