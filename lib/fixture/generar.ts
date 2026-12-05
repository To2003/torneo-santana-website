// Generador de fixture. Funciones puras: no tocan la base ni React, y están
// probadas en generar.test.ts. Trabajan con ids de equipo (números).
//
// Un partido con visitante null es "queda libre" (así se guarda en la base).

export type IdEquipo = number

export interface PartidoGenerado {
  local: IdEquipo
  visitante: IdEquipo | null
}

export interface FechaGenerada {
  // 1, 2, 3… dentro de lo generado; al guardar se le suma el número de arranque
  indice: number
  partidos: PartidoGenerado[]
}

// --- Liga: todos contra todos (método del círculo) -----------------------------
//
// Con cantidad impar se agrega un equipo fantasma: quien le toca al fantasma
// queda libre esa fecha. En una vuelta completa cada equipo queda libre
// exactamente una vez, así que el libre rota parejo (ningún equipo repite libre
// antes de que todos hayan quedado una vez).
// Localía (tabla de Berger): el equipo fijo alterna fecha a fecha y el resto
// según su posición en el círculo. Resultado: con cantidad par, nadie tiene más
// de un partido de diferencia entre local y visitante; con impar, como mucho dos.
export function ligaTodosContraTodos(equipos: IdEquipo[]): FechaGenerada[] {
  if (equipos.length < 2) return []
  const FANTASMA = null
  const ronda: (IdEquipo | null)[] = [...equipos]
  if (ronda.length % 2 === 1) ronda.push(FANTASMA)

  const n = ronda.length
  const fechas: FechaGenerada[] = []

  for (let r = 0; r < n - 1; r++) {
    const partidos: PartidoGenerado[] = []
    const libres: PartidoGenerado[] = []
    for (let i = 0; i < n / 2; i++) {
      const a = ronda[i]
      const b = ronda[n - 1 - i]
      if (a === FANTASMA || b === FANTASMA) {
        libres.push({ local: (a ?? b) as IdEquipo, visitante: null })
        continue
      }
      // Localía: el fijo (i = 0) alterna cada fecha; el resto según su posición
      const invertir = i === 0 ? r % 2 === 1 : i % 2 === 0
      partidos.push(invertir ? { local: b, visitante: a } : { local: a, visitante: b })
    }
    // El libre va al final de la fecha, como se cargaba en 2026
    fechas.push({ indice: r + 1, partidos: [...partidos, ...libres] })
    // Rotación del círculo: el primero queda fijo, el resto gira
    ronda.splice(1, 0, ronda.pop()!)
  }
  return fechas
}

// --- Liga con zonas -------------------------------------------------------------
//
// Todos contra todos dentro de cada zona. La fecha k junta la fecha k de cada
// zona (se juegan el mismo día). Si una zona tiene menos fechas, en las últimas
// no juega.
export function ligaPorZonas(zonas: Record<string, IdEquipo[]>): FechaGenerada[] {
  const porZona = Object.values(zonas).map(ligaTodosContraTodos)
  const total = Math.max(0, ...porZona.map(f => f.length))
  return Array.from({ length: total }, (_, k) => ({
    indice: k + 1,
    partidos: [
      // primero los partidos de todas las zonas, después los libres
      ...porZona.flatMap(z => z[k]?.partidos.filter(p => p.visitante !== null) ?? []),
      ...porZona.flatMap(z => z[k]?.partidos.filter(p => p.visitante === null) ?? []),
    ],
  }))
}

// --- Copa: solo cruces contra la otra zona ---------------------------------------
//
// Los de la misma zona ya se enfrentaron en la clasificación. Cada equipo de la
// zona A juega una vez contra cada equipo de la zona B. Si las zonas tienen
// distinto tamaño, a la chica se le agregan fantasmas: quien enfrenta a un
// fantasma queda libre, y cada uno de los que sobran queda libre una sola vez.
export function copaCruzada(zonaA: IdEquipo[], zonaB: IdEquipo[]): FechaGenerada[] {
  if (zonaA.length === 0 || zonaB.length === 0) return []
  const m = Math.max(zonaA.length, zonaB.length)
  const a: (IdEquipo | null)[] = [...zonaA, ...Array(m - zonaA.length).fill(null)]
  const b: (IdEquipo | null)[] = [...zonaB, ...Array(m - zonaB.length).fill(null)]

  const fechas: FechaGenerada[] = []
  for (let r = 0; r < m; r++) {
    const partidos: PartidoGenerado[] = []
    const libres: PartidoGenerado[] = []
    for (let i = 0; i < m; i++) {
      const x = a[i]
      const y = b[(i + r) % m]
      if (x === null && y === null) continue
      if (x === null || y === null) {
        libres.push({ local: (x ?? y) as IdEquipo, visitante: null })
        continue
      }
      // Localía alternada entre zonas
      partidos.push((r + i) % 2 === 0 ? { local: x, visitante: y } : { local: y, visitante: x })
    }
    fechas.push({ indice: r + 1, partidos: [...partidos, ...libres] })
  }
  return fechas
}

// --- Playoff: primera ronda por siembra --------------------------------------------
//
// `siembra` viene ordenada por v_posiciones.posicion de la copa (1° primero).
// El 1° contra el último, el 2° contra el anteúltimo… Con cantidad impar el 1°
// pasa directo (queda libre en la primera ronda).
// Hasta 8 equipos se usa el mismo orden de llave que arma lib/llaves.ts
// (1°v8°, 4°v5°, 2°v7°, 3°v6°), para que las semis crucen bien.
export function primeraRondaPlayoff(siembra: IdEquipo[]): PartidoGenerado[] {
  const n = siembra.length
  if (n < 2) return []
  const semilla = (pos: number): IdEquipo | null => (pos <= n ? siembra[pos - 1] : null)

  let cruces: [number, number][]
  if (n <= 4) cruces = [[1, 4], [2, 3]]
  else if (n <= 8) cruces = [[1, 8], [4, 5], [2, 7], [3, 6]]
  else {
    // Más de 8: emparejamiento simple 1 contra último, sin orden de llave
    const tamano = n % 2 === 0 ? n : n + 1
    cruces = Array.from({ length: tamano / 2 }, (_, i) => [i + 1, tamano - i] as [number, number])
  }

  const partidos: PartidoGenerado[] = []
  const libres: PartidoGenerado[] = []
  for (const [x, y] of cruces) {
    const a = semilla(x)
    const b = semilla(y)
    if (a === null && b === null) continue
    if (a === null || b === null) libres.push({ local: (a ?? b) as IdEquipo, visitante: null })
    else partidos.push({ local: a, visitante: b }) // el mejor sembrado es local
  }
  return [...partidos, ...libres]
}

// --- Horarios ------------------------------------------------------------------------

// Horario por defecto de cada partido de una fecha: desde la hora de arranque,
// uno por hora ("14:00", "15:00"…). El libre no lleva horario.
export function horariosPorDefecto(cantidad: number, desde = '14:00'): string[] {
  const [h, m] = desde.split(':').map(Number)
  return Array.from({ length: cantidad }, (_, i) => {
    const total = (h * 60 + (m || 0)) + i * 60
    return `${String(Math.floor(total / 60) % 24).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`
  })
}
