import type { CruceLlave, Equipo, Llave, ParticipanteCruce, Partido, Posicion, RondaLlave } from '@/lib/types'

// Armado de las llaves de Playoff (Copa de Oro) y Playout (Copa de Plata).
// Lógica pura: recibe la tabla final de la Copa y los partidos de las llaves,
// y devuelve quién juega contra quién en cada cruce. Nadie queda afuera: el que
// pierde sigue jugando por el mejor puesto posible (el que cae en cuartos pelea
// del 5° al 8°, el que cae en semis juega por el 3°).
//
// Con 7 equipos (Playout) no hay 8°: el 1° queda sin rival en cuartos y pasa
// directo a semis. Esos lados vacíos se marcan como "libre" y se resuelven solos.

type Lado =
  | { tipo: 'semilla'; posicion: number }
  | { tipo: 'ganador' | 'perdedor'; cruce: string }

interface DefinicionCruce {
  id: string
  titulo: string
  local: Lado
  visitante: Lado
  puestos?: [number, number] // puestos que define: [ganador, perdedor]
}

const semilla = (posicion: number): Lado => ({ tipo: 'semilla', posicion })
const ganador = (cruce: string): Lado => ({ tipo: 'ganador', cruce })
const perdedor = (cruce: string): Lado => ({ tipo: 'perdedor', cruce })

// El orden de los cuartos importa: c1 y c2 se cruzan en una semi, c3 y c4 en la otra
const CUARTOS: DefinicionCruce[] = [
  { id: 'c1', titulo: '1° vs 8°', local: semilla(1), visitante: semilla(8) },
  { id: 'c2', titulo: '4° vs 5°', local: semilla(4), visitante: semilla(5) },
  { id: 'c3', titulo: '2° vs 7°', local: semilla(2), visitante: semilla(7) },
  { id: 'c4', titulo: '3° vs 6°', local: semilla(3), visitante: semilla(6) }
]
const SEMIS: DefinicionCruce[] = [
  { id: 's1', titulo: 'Semifinal 1', local: ganador('c1'), visitante: ganador('c2') },
  { id: 's2', titulo: 'Semifinal 2', local: ganador('c3'), visitante: ganador('c4') }
]
const FINALES: DefinicionCruce[] = [
  { id: 'f', titulo: 'Final', local: ganador('s1'), visitante: ganador('s2'), puestos: [1, 2] },
  { id: 't', titulo: '3er puesto', local: perdedor('s1'), visitante: perdedor('s2'), puestos: [3, 4] }
]
const SEMIS_QUINTO: DefinicionCruce[] = [
  { id: 'q1', titulo: 'Semi por el 5° (1)', local: perdedor('c1'), visitante: perdedor('c2') },
  { id: 'q2', titulo: 'Semi por el 5° (2)', local: perdedor('c3'), visitante: perdedor('c4') }
]
const FINALES_QUINTO: DefinicionCruce[] = [
  { id: 'q5', titulo: '5° puesto', local: ganador('q1'), visitante: ganador('q2'), puestos: [5, 6] },
  { id: 'q7', titulo: '7° puesto', local: perdedor('q1'), visitante: perdedor('q2'), puestos: [7, 8] }
]

const NOMBRES_CRUCE: Record<string, string> = Object.fromEntries(
  [...CUARTOS, ...SEMIS, ...SEMIS_QUINTO].map(c => [c.id, c.titulo])
)

function describirLado(lado: Lado): string {
  if (lado.tipo === 'semilla') return `${lado.posicion}° de la Copa`
  const cruce = NOMBRES_CRUCE[lado.cruce] ?? lado.cruce
  return `${lado.tipo === 'ganador' ? 'Ganador' : 'Perdedor'} de ${cruce}`
}

// Resultado de un lado: un equipo concreto, nadie (libre) o todavía no se sabe
type Resuelto = { estado: 'equipo'; equipo: Equipo } | { estado: 'libre' } | { estado: 'pendiente' }

export function armarLlave(
  id: Llave['id'],
  titulo: string,
  descripcion: string,
  tabla: Posicion[],
  partidos: Partido[]
): Llave {
  const semillaPorEquipo = new Map(tabla.map(p => [p.equipo.id, p.posicion]))
  const salida = new Map<string, { ganador: Resuelto; perdedor: Resuelto }>()
  const cruces = new Map<string, CruceLlave>()

  const resolver = (lado: Lado): Resuelto => {
    if (lado.tipo === 'semilla') {
      const pos = tabla.find(p => p.posicion === lado.posicion)
      return pos ? { estado: 'equipo', equipo: pos.equipo } : { estado: 'libre' }
    }
    return salida.get(lado.cruce)?.[lado.tipo] ?? { estado: 'pendiente' }
  }

  const participante = (lado: Lado, r: Resuelto): ParticipanteCruce => ({
    equipo: r.estado === 'equipo' ? r.equipo : undefined,
    semilla: r.estado === 'equipo' ? semillaPorEquipo.get(r.equipo.id) : undefined,
    libre: r.estado === 'libre',
    origen: describirLado(lado)
  })

  const procesar = (def: DefinicionCruce): CruceLlave => {
    const a = resolver(def.local)
    const b = resolver(def.visitante)
    const cruce: CruceLlave = {
      id: def.id,
      titulo: def.titulo,
      local: participante(def.local, a),
      visitante: participante(def.visitante, b)
    }

    let ganadorR: Resuelto = { estado: 'pendiente' }
    let perdedorR: Resuelto = { estado: 'pendiente' }

    if (a.estado === 'equipo' && b.estado === 'equipo') {
      // Se busca el partido por los dos equipos, sin importar quién figura de local en la hoja
      const partido = partidos.find(p =>
        (p.equipoLocal === a.equipo.id && p.equipoVisitante === b.equipo.id) ||
        (p.equipoLocal === b.equipo.id && p.equipoVisitante === a.equipo.id)
      )
      if (partido) {
        cruce.partido = partido
        if (partido.jugado) {
          const aEsLocal = partido.equipoLocal === a.equipo.id
          const setsA = (aEsLocal ? partido.setsLocal : partido.setsVisitante) ?? 0
          const setsB = (aEsLocal ? partido.setsVisitante : partido.setsLocal) ?? 0
          cruce.local.sets = setsA
          cruce.visitante.sets = setsB
          if (setsA !== setsB) {
            ganadorR = setsA > setsB ? a : b
            perdedorR = setsA > setsB ? b : a
          }
        }
      }
    } else if (a.estado === 'libre' || b.estado === 'libre') {
      // Sin rival: el otro lado avanza solo (o queda pendiente si todavía no se sabe quién es)
      ganadorR = a.estado === 'libre' ? b : a
      perdedorR = { estado: 'libre' }
    }

    if (ganadorR.estado === 'equipo') cruce.ganadorId = ganadorR.equipo.id
    salida.set(def.id, { ganador: ganadorR, perdedor: perdedorR })
    cruces.set(def.id, cruce)
    return cruce
  }

  const ronda = (nombre: string, defs: DefinicionCruce[]): RondaLlave => ({ nombre, cruces: defs.map(procesar) })

  // Se procesan en orden: cada ronda depende de los resultados de la anterior
  const rondas = [
    ronda('Cuartos de final', CUARTOS),
    ronda('Semifinales', SEMIS),
    ronda('Final', FINALES)
  ]
  const puestos = [
    ronda('Semis por el 5° puesto', SEMIS_QUINTO),
    ronda('5° y 7° puesto', FINALES_QUINTO)
  ]

  const clasificacion: Llave['clasificacion'] = []
  for (const def of [...FINALES, ...FINALES_QUINTO]) {
    const resultado = salida.get(def.id)
    if (!resultado || !def.puestos) continue
    if (resultado.ganador.estado === 'equipo') clasificacion.push({ puesto: def.puestos[0], equipo: resultado.ganador.equipo })
    if (resultado.perdedor.estado === 'equipo') clasificacion.push({ puesto: def.puestos[1], equipo: resultado.perdedor.equipo })
  }
  clasificacion.sort((x, y) => x.puesto - y.puesto)

  return { id, titulo, descripcion, rondas, puestos, clasificacion }
}
