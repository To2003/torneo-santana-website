// Playoff (T6): configuración, primera ronda y avance de ronda. Lógica pura,
// sin base ni React, con tests en playoff.test.ts.
//
// La llave es la clásica de eliminación: 1 contra el último, 2 contra el
// anteúltimo…, ordenada para que el 1 y el 2 solo se crucen en la final.
// Con cantidad que no es potencia de 2, los mejores sembrados pasan directo
// (quedan "libres" en la primera ronda). Es la misma estructura que dibuja el
// sitio (lib/llaves.ts): cuartos 1-8, 4-5, 2-7, 3-6; semis entre ganadores
// de a pares; final y tercer puesto.

export interface ConfigPlayoff {
  activo: boolean
  // De qué torneo salen las posiciones que arman la llave (null = el mismo torneo)
  siembra_de: number | null
  // Cuántos clasifican (null = todos)
  clasifican: number | null
  cruce: string // por ahora solo '1_vs_ultimo'
  tercer_puesto: boolean
  mejor_de: number // 3 o 5, en las rondas
  mejor_de_final: number // 3 o 5, en la final
}

export const CRUCE_1_VS_ULTIMO = '1_vs_ultimo'

export const CONFIG_POR_DEFECTO: ConfigPlayoff = {
  activo: true, siembra_de: null, clasifican: null, cruce: CRUCE_1_VS_ULTIMO, tercer_puesto: true, mejor_de: 3, mejor_de_final: 3,
}

// torneos.playoff es jsonb: se aceptan valores faltantes o de otro tipo
export function normalizarConfigPlayoff(valor: unknown): ConfigPlayoff | null {
  if (!valor || typeof valor !== 'object') return null
  const o = valor as Record<string, unknown>
  const entero = (v: unknown) => (v === null || v === undefined || v === '' ? null : Number.isFinite(Number(v)) ? Math.trunc(Number(v)) : null)
  const mejorDe = (v: unknown) => (Number(v) === 5 ? 5 : 3)
  const clasifican = entero(o.clasifican)
  return {
    activo: o.activo !== false,
    siembra_de: entero(o.siembra_de),
    clasifican: clasifican !== null && clasifican >= 2 ? clasifican : null,
    cruce: typeof o.cruce === 'string' && o.cruce ? o.cruce : CRUCE_1_VS_ULTIMO,
    tercer_puesto: o.tercer_puesto !== false,
    mejor_de: mejorDe(o.mejor_de),
    mejor_de_final: mejorDe(o.mejor_de_final ?? o.mejor_de),
  }
}

// Orden de las semillas en la llave: para 8 → 1, 8, 4, 5, 2, 7, 3, 6
export function ordenDeSiembra(tamano: number): number[] {
  let orden = [1]
  while (orden.length < tamano) {
    const m = orden.length * 2
    orden = orden.flatMap(s => [s, m + 1 - s])
  }
  return orden
}

export function tamanoDeLlave(equipos: number): number {
  let t = 1
  while (t < equipos) t *= 2
  return t
}

export interface CruceInicial {
  local: number
  visitante: number | null // null = pasa directo
  semillaLocal: number
  semillaVisitante: number | null
}

// Primera ronda con la siembra dada (ids de equipo en orden: el 1° primero).
// En el orden de la llave, con los libres en su lugar (no al final): el orden
// importa para armar la ronda siguiente.
export function primeraRonda(siembra: number[]): CruceInicial[] {
  const n = siembra.length
  if (n < 2) return []
  const orden = ordenDeSiembra(tamanoDeLlave(n))
  const cruces: CruceInicial[] = []
  for (let i = 0; i < orden.length; i += 2) {
    const [a, b] = [orden[i], orden[i + 1]].sort((x, y) => x - y) // el mejor sembrado es local
    if (a > n) continue
    cruces.push({ local: siembra[a - 1], visitante: b <= n ? siembra[b - 1] : null, semillaLocal: a, semillaVisitante: b <= n ? b : null })
  }
  return cruces
}

export function nombreRonda(partidos: number): string {
  if (partidos <= 1) return 'Final'
  if (partidos === 2) return 'Semifinales'
  if (partidos <= 4) return 'Cuartos de final'
  if (partidos <= 8) return 'Octavos de final'
  return `Ronda de ${partidos * 2}`
}

// --- Avance de ronda -------------------------------------------------------------

export interface PartidoRonda {
  local: number
  visitante: number | null // null = libre (pasa directo)
  setsLocal: number | null
  setsVisitante: number | null
}

export type SiguienteRonda =
  | { tipo: 'ronda'; nombre: string; partidos: { local: number; visitante: number | null }[] }
  | { tipo: 'faltan'; faltan: PartidoRonda[] }
  | { tipo: 'terminado'; campeon: number; subcampeon: number | null }
  | { tipo: 'vacio' }

function ganadorDe(p: PartidoRonda): number | null {
  if (p.visitante === null) return p.local
  if (p.setsLocal === null || p.setsVisitante === null || p.setsLocal === p.setsVisitante) return null
  return p.setsLocal > p.setsVisitante ? p.local : p.visitante
}

function perdedorDe(p: PartidoRonda): number | null {
  const g = ganadorDe(p)
  if (g === null || p.visitante === null) return null
  return g === p.local ? p.visitante : p.local
}

// Recibe las rondas jugadas (cada fecha de playoff, en orden, con sus partidos
// en el orden de la llave) y dice qué sigue. Los partidos "de la llave" de cada
// ronda son los que juegan los ganadores de la anterior: el resto (tercer
// puesto, partidos por el 5°, como en 2026) no cuenta para avanzar.
export function siguienteRonda(rondas: PartidoRonda[][], tercerPuesto: boolean): SiguienteRonda {
  if (rondas.length === 0 || rondas[0].length === 0) return { tipo: 'vacio' }

  let principales = rondas[0]
  let anteriores: PartidoRonda[] = []
  for (let r = 1; r < rondas.length; r++) {
    const vivos = new Set(principales.map(ganadorDe).filter((x): x is number => x !== null))
    anteriores = principales
    principales = rondas[r].filter(p => vivos.has(p.local) && (p.visitante === null || vivos.has(p.visitante)))
  }

  const faltan = principales.filter(p => ganadorDe(p) === null)
  // En la última ronda (la final) también tiene que estar cargado el tercer puesto
  if (principales.length === 1) {
    const perdedoresSemis = new Set(anteriores.map(perdedorDe).filter((x): x is number => x !== null))
    const tercero = rondas[rondas.length - 1].find(p => p.visitante !== null && perdedoresSemis.has(p.local) && perdedoresSemis.has(p.visitante))
    if (tercero && ganadorDe(tercero) === null) faltan.push(tercero)
  }
  if (faltan.length) return { tipo: 'faltan', faltan }

  const ganadores = principales.map(ganadorDe) as number[]
  if (ganadores.length === 1) {
    return { tipo: 'terminado', campeon: ganadores[0], subcampeon: perdedorDe(principales[0]) }
  }

  const partidos: { local: number; visitante: number | null }[] = []
  for (let i = 0; i < ganadores.length; i += 2) partidos.push({ local: ganadores[i], visitante: ganadores[i + 1] ?? null })

  // Si lo que sigue es la final y hay tercer puesto: los perdedores de las semis
  if (partidos.length === 1 && tercerPuesto && principales.length === 2) {
    const [a, b] = principales.map(perdedorDe)
    if (a !== null && b !== null) partidos.push({ local: a, visitante: b })
  }
  return { tipo: 'ronda', nombre: nombreRonda(Math.ceil(ganadores.length / 2)), partidos }
}
