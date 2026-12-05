import { describe, expect, it } from 'vitest'
import {
  copaCruzada, horariosPorDefecto, ligaPorZonas, ligaTodosContraTodos, primeraRondaPlayoff,
  type FechaGenerada,
} from './generar'

const equipos = (n: number, desde = 1) => Array.from({ length: n }, (_, i) => desde + i)
const clave = (a: number, b: number) => [a, b].sort((x, y) => x - y).join('-')

// Chequeos comunes a cualquier fixture
function nadieRepiteEnUnaFecha(fechas: FechaGenerada[]) {
  for (const f of fechas) {
    const vistos = f.partidos.flatMap(p => (p.visitante === null ? [p.local] : [p.local, p.visitante]))
    expect(new Set(vistos).size, `fecha ${f.indice}`).toBe(vistos.length)
  }
}

function paresJugados(fechas: FechaGenerada[]) {
  return fechas.flatMap(f => f.partidos.filter(p => p.visitante !== null).map(p => clave(p.local, p.visitante!)))
}

function libresPorEquipo(fechas: FechaGenerada[]) {
  const libres = new Map<number, number>()
  for (const f of fechas) for (const p of f.partidos) if (p.visitante === null) libres.set(p.local, (libres.get(p.local) ?? 0) + 1)
  return libres
}

describe('liga todos contra todos', () => {
  for (const n of [4, 5, 6, 7, 8, 15]) {
    it(`${n} equipos: cada par juega exactamente una vez y nadie juega dos veces por fecha`, () => {
      const fechas = ligaTodosContraTodos(equipos(n))
      // Par: n-1 fechas. Impar: n fechas (una por cada libre)
      expect(fechas).toHaveLength(n % 2 === 0 ? n - 1 : n)
      nadieRepiteEnUnaFecha(fechas)

      const pares = paresJugados(fechas)
      expect(pares).toHaveLength((n * (n - 1)) / 2)
      expect(new Set(pares).size).toBe(pares.length)

      // Todos juegan en cada fecha salvo el libre
      for (const f of fechas) {
        const jugando = f.partidos.flatMap(p => (p.visitante === null ? [] : [p.local, p.visitante]))
        expect(jugando).toHaveLength(n % 2 === 0 ? n : n - 1)
      }
    })
  }

  for (const n of [5, 7, 15]) {
    it(`${n} equipos (impar): el libre rota parejo, uno por fecha y cada equipo una sola vez`, () => {
      const fechas = ligaTodosContraTodos(equipos(n))
      for (const f of fechas) expect(f.partidos.filter(p => p.visitante === null)).toHaveLength(1)
      const libres = libresPorEquipo(fechas)
      expect(libres.size).toBe(n)
      for (const veces of libres.values()) expect(veces).toBe(1)
    })
  }

  it('con cantidad par no hay libres', () => {
    expect(libresPorEquipo(ligaTodosContraTodos(equipos(8))).size).toBe(0)
  })

  it('la localía está repartida: par, diferencia de 1 como mucho; impar, de 2', () => {
    for (const n of [4, 5, 6, 7, 8, 10, 15]) {
      const fechas = ligaTodosContraTodos(equipos(n))
      const jugados = fechas.flatMap(f => f.partidos).filter(p => p.visitante !== null)
      for (const id of equipos(n)) {
        const locales = jugados.filter(p => p.local === id).length
        const visitas = jugados.filter(p => p.visitante === id).length
        expect(locales, `equipo ${id} de ${n}`).toBeGreaterThan(0)
        expect(Math.abs(locales - visitas), `equipo ${id} de ${n}`).toBeLessThanOrEqual(n % 2 === 0 ? 1 : 2)
      }
    }
  })

  it('menos de dos equipos no genera nada', () => {
    expect(ligaTodosContraTodos([1])).toEqual([])
  })
})

describe('liga con zonas', () => {
  it('cada uno juega solo contra su zona; la fecha k junta la k de cada zona (7 y 8 equipos, como 2026)', () => {
    const zona1 = equipos(7, 1)
    const zona2 = equipos(8, 101)
    const fechas = ligaPorZonas({ '1': zona1, '2': zona2 })
    expect(fechas).toHaveLength(7)
    nadieRepiteEnUnaFecha(fechas)

    const pares = paresJugados(fechas)
    expect(pares).toHaveLength(21 + 28)
    expect(new Set(pares).size).toBe(pares.length)
    for (const p of fechas.flatMap(f => f.partidos).filter(p => p.visitante !== null)) {
      expect(zona1.includes(p.local)).toBe(zona1.includes(p.visitante!))
    }
    // Zona 1 (impar) tiene un libre por fecha; zona 2 (par) ninguno
    for (const f of fechas) expect(f.partidos.filter(p => p.visitante === null)).toHaveLength(1)
  })
})

describe('copa: solo cruces contra la otra zona', () => {
  for (const [a, b] of [[4, 4], [3, 4], [4, 3], [2, 5]]) {
    it(`${a} contra ${b}: cada cruce entre zonas una vez, nunca dos de la misma zona`, () => {
      const zonaA = equipos(a, 1)
      const zonaB = equipos(b, 101)
      const fechas = copaCruzada(zonaA, zonaB)
      expect(fechas).toHaveLength(Math.max(a, b))
      nadieRepiteEnUnaFecha(fechas)

      const pares = paresJugados(fechas)
      expect(pares).toHaveLength(a * b)
      expect(new Set(pares).size).toBe(pares.length)
      for (const p of fechas.flatMap(f => f.partidos).filter(p => p.visitante !== null)) {
        expect(zonaA.includes(p.local)).not.toBe(zonaA.includes(p.visitante!))
      }

      // Cada equipo de la zona grande queda libre tantas veces como la diferencia
      // de tamaño (con 3 contra 4, como la Plata 2026, una vez cada uno). Los de la
      // zona chica juegan siempre.
      const libres = libresPorEquipo(fechas)
      const grande = a >= b ? zonaA : zonaB
      expect(libres.size).toBe(a === b ? 0 : grande.length)
      for (const [id, veces] of libres) {
        expect(grande.includes(id)).toBe(true)
        expect(veces).toBe(Math.abs(a - b))
      }
    })
  }
})

describe('playoff: primera ronda por siembra', () => {
  const s = (n: number) => equipos(n, 1) // el id es la posición

  it('8 equipos: 1°v8°, 4°v5°, 2°v7°, 3°v6° (mismo orden de llave que lib/llaves.ts)', () => {
    expect(primeraRondaPlayoff(s(8))).toEqual([
      { local: 1, visitante: 8 }, { local: 4, visitante: 5 },
      { local: 2, visitante: 7 }, { local: 3, visitante: 6 },
    ])
  })

  it('7 equipos (impar): el 1° pasa directo', () => {
    const r = primeraRondaPlayoff(s(7))
    expect(r).toContainEqual({ local: 1, visitante: null })
    expect(r.filter(p => p.visitante !== null)).toEqual([
      { local: 4, visitante: 5 }, { local: 2, visitante: 7 }, { local: 3, visitante: 6 },
    ])
  })

  it('6, 5 y 4 equipos', () => {
    expect(primeraRondaPlayoff(s(6)).filter(p => p.visitante === null).map(p => p.local)).toEqual([1, 2])
    expect(primeraRondaPlayoff(s(5)).filter(p => p.visitante === null).map(p => p.local)).toEqual([1, 2, 3])
    expect(primeraRondaPlayoff(s(4))).toEqual([{ local: 1, visitante: 4 }, { local: 2, visitante: 3 }])
  })

  it('3 equipos: el 1° pasa directo a la final', () => {
    expect(primeraRondaPlayoff(s(3))).toEqual([{ local: 2, visitante: 3 }, { local: 1, visitante: null }])
  })

  it('más de 8: 1 contra el último', () => {
    const r = primeraRondaPlayoff(s(10))
    expect(r[0]).toEqual({ local: 1, visitante: 10 })
    expect(r).toHaveLength(5)
  })
})

describe('horarios por defecto', () => {
  it('uno por hora desde el arranque', () => {
    expect(horariosPorDefecto(3, '13:30')).toEqual(['13:30', '14:30', '15:30'])
    expect(horariosPorDefecto(2)).toEqual(['14:00', '15:00'])
  })
})
