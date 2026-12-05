// Qué temporada (grupo de torneos) muestra el sitio por defecto. Lógica pura,
// con tests en temporadas.test.ts.
//
// Regla:
//  1. El grupo con algún torneo activo + visible QUE TENGA partidos o inscripciones.
//  2. Si no hay, el grupo visible más reciente que tenga partidos con resultado.
//  3. Un grupo visible sin equipos ni fechas no se elige nunca por defecto:
//     aparece solo en el selector, con "Arranca el <fecha>".
//  4. Un torneo con visible = false no cuenta para nada (ni siquiera llega acá:
//     las consultas públicas ya lo filtran; igual se descarta por las dudas).

export interface TorneoParaElegir {
  id: number
  grupo: string
  temporada: number
  activo: boolean
  visible: boolean
  creado_en?: string | null
}

export interface ConteoTorneo {
  torneoId: number
  partidos: number // partidos de verdad (sin libres) en sus fechas
  jugados: number // con resultado cargado
  inscripciones: number
}

export interface Temporada {
  grupo: string
  temporada: number // la más alta de sus torneos
  torneoIds: number[] // solo los visibles
  enJuego: boolean // algún torneo activo + visible con partidos o inscripciones
  partidos: number
  jugados: number
  inscripciones: number
}

// Las temporadas visibles, de la más reciente a la más vieja (temporada más
// alta; a igual temporada, el torneo creado más tarde)
export function resumirTemporadas(torneos: TorneoParaElegir[], conteos: ConteoTorneo[]): Temporada[] {
  const visibles = torneos.filter(t => t.visible)
  const conteo = new Map(conteos.map(c => [c.torneoId, c]))
  const grupos = new Map<string, { t: Temporada; creado: string }>()
  for (const torneo of visibles) {
    const c = conteo.get(torneo.id) ?? { torneoId: torneo.id, partidos: 0, jugados: 0, inscripciones: 0 }
    const actual = grupos.get(torneo.grupo) ?? {
      t: { grupo: torneo.grupo, temporada: torneo.temporada, torneoIds: [], enJuego: false, partidos: 0, jugados: 0, inscripciones: 0 },
      creado: '',
    }
    actual.t.temporada = Math.max(actual.t.temporada, torneo.temporada)
    actual.t.torneoIds.push(torneo.id)
    actual.t.partidos += c.partidos
    actual.t.jugados += c.jugados
    actual.t.inscripciones += c.inscripciones
    if (torneo.activo && (c.partidos > 0 || c.inscripciones > 0)) actual.t.enJuego = true
    if ((torneo.creado_en ?? '') > actual.creado) actual.creado = torneo.creado_en ?? ''
    grupos.set(torneo.grupo, actual)
  }
  return [...grupos.values()]
    .sort((a, b) => b.t.temporada - a.t.temporada || b.creado.localeCompare(a.creado))
    .map(g => g.t)
}

export const tieneDatos = (t: Temporada) => t.partidos > 0 || t.inscripciones > 0

// La temporada por defecto (o null si ninguna tiene nada para mostrar)
export function elegirTemporada(temporadas: Temporada[]): string | null {
  return (temporadas.find(t => t.enJuego) ?? temporadas.find(t => t.jugados > 0))?.grupo ?? null
}

// Qué necesita cada página para no quedar vacía
export type Necesita = 'partidos' | 'inscripciones'

// La temporada de una página: la pedida en la URL si es visible; si no, la
// por defecto; y si a esa le falta lo que la página necesita, la más reciente
// que sí lo tenga (nunca una página vacía habiendo temporadas con datos).
export function temporadaPara(temporadas: Temporada[], pedida?: string | null, necesita?: Necesita): string | null {
  if (pedida && temporadas.some(t => t.grupo === pedida)) return pedida
  const porDefecto = elegirTemporada(temporadas)
  if (!necesita) return porDefecto
  const sirve = (t: Temporada) => (necesita === 'partidos' ? t.partidos > 0 : t.inscripciones > 0)
  const elegida = temporadas.find(t => t.grupo === porDefecto)
  if (elegida && sirve(elegida)) return porDefecto
  return temporadas.find(sirve)?.grupo ?? porDefecto
}

// La temporada que "arranca": la más reciente que todavía no tiene partidos
// (la en juego si recién tiene inscriptos, o una nueva que se publicó vacía).
// Solo si es más nueva que la última con resultados.
export function temporadaQueArranca(temporadas: Temporada[]): Temporada | null {
  const ultimaConResultados = temporadas.findIndex(t => t.jugados > 0)
  const candidatas = ultimaConResultados === -1 ? temporadas : temporadas.slice(0, ultimaConResultados)
  return candidatas.find(t => t.partidos === 0) ?? null
}
