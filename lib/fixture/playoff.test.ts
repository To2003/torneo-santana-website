import { describe, expect, it } from 'vitest'
import { normalizarConfigPlayoff, ordenDeSiembra, primeraRonda, siguienteRonda, type PartidoRonda } from './playoff'

const p = (local: number, visitante: number | null, sl: number | null = null, sv: number | null = null): PartidoRonda =>
  ({ local, visitante, setsLocal: sl, setsVisitante: sv })

describe('primera ronda', () => {
  it('orden de la llave: 1-8, 4-5, 2-7, 3-6 (igual que el sitio)', () => {
    expect(ordenDeSiembra(8)).toEqual([1, 8, 4, 5, 2, 7, 3, 6])
    expect(ordenDeSiembra(4)).toEqual([1, 4, 2, 3])
  })

  it('8 equipos: cuatro cruces, el mejor sembrado de local', () => {
    const r = primeraRonda([11, 12, 13, 14, 15, 16, 17, 18])
    expect(r.map(c => [c.semillaLocal, c.semillaVisitante])).toEqual([[1, 8], [4, 5], [2, 7], [3, 6]])
    expect(r[0]).toMatchObject({ local: 11, visitante: 18 })
  })

  it('cantidad impar: el mejor pasa directo, en su lugar de la llave', () => {
    const r = primeraRonda([11, 12, 13, 14, 15, 16, 17])
    expect(r.map(c => [c.semillaLocal, c.semillaVisitante])).toEqual([[1, null], [4, 5], [2, 7], [3, 6]])
    expect(r[0]).toMatchObject({ local: 11, visitante: null })
  })

  it('6 equipos: pasan directo el 1 y el 2', () => {
    expect(primeraRonda([1, 2, 3, 4, 5, 6]).map(c => [c.semillaLocal, c.semillaVisitante])).toEqual([[1, null], [4, 5], [2, null], [3, 6]])
  })

  it('menos de dos equipos: nada', () => {
    expect(primeraRonda([7])).toEqual([])
  })
})

describe('siguiente ronda', () => {
  // Cuartos con 8: ganan 1, 5, 2, 3
  const cuartos = [p(1, 8, 2, 0), p(4, 5, 1, 2), p(2, 7, 2, 1), p(3, 6, 2, 0)]

  it('de cuartos a semis: ganadores de a pares, en el orden de la llave', () => {
    expect(siguienteRonda([cuartos], true)).toEqual({ tipo: 'ronda', nombre: 'Semifinales', partidos: [{ local: 1, visitante: 5 }, { local: 2, visitante: 3 }] })
  })

  it('de semis a la final, con tercer puesto entre los perdedores', () => {
    const semis = [p(1, 5, 2, 1), p(2, 3, 0, 2)]
    expect(siguienteRonda([cuartos, semis], true)).toEqual({
      tipo: 'ronda', nombre: 'Final', partidos: [{ local: 1, visitante: 3 }, { local: 5, visitante: 2 }],
    })
    // Sin tercer puesto, solo la final
    expect(siguienteRonda([cuartos, semis], false)).toMatchObject({ partidos: [{ local: 1, visitante: 3 }] })
  })

  it('si falta un resultado, dice cuál', () => {
    const r = siguienteRonda([[p(1, 8, 2, 0), p(4, 5), p(2, 7, 2, 1), p(3, 6, null, null)]], true)
    expect(r).toEqual({ tipo: 'faltan', faltan: [p(4, 5), p(3, 6, null, null)] })
  })

  it('impar con libre: el que pasa directo avanza solo', () => {
    const r = siguienteRonda([[p(1, null), p(4, 5, 0, 2), p(2, 7, 2, 0), p(3, 6, 1, 2)]], true)
    expect(r).toMatchObject({ tipo: 'ronda', partidos: [{ local: 1, visitante: 5 }, { local: 2, visitante: 6 }] })
  })

  it('con la final jugada: campeón y subcampeón (y exige el tercer puesto)', () => {
    const semis = [p(1, 5, 2, 1), p(2, 3, 0, 2)]
    expect(siguienteRonda([cuartos, semis, [p(1, 3, 3, 1), p(5, 2)]], true)).toEqual({ tipo: 'faltan', faltan: [p(5, 2)] })
    expect(siguienteRonda([cuartos, semis, [p(1, 3, 3, 1), p(5, 2, 2, 0)]], true)).toEqual({ tipo: 'terminado', campeon: 1, subcampeon: 3 })
  })

  it('ignora partidos que no son de la llave (los "por el 5°" de 2026)', () => {
    const semis = [p(1, 5, 2, 1), p(8, 4, 2, 0), p(2, 3, 2, 0), p(7, 6, 0, 2)]
    // 8-4 y 7-6 son entre perdedores de cuartos: no cuentan
    expect(siguienteRonda([cuartos, semis], true)).toMatchObject({ tipo: 'ronda', partidos: [{ local: 1, visitante: 2 }, { local: 5, visitante: 3 }] })
  })

  it('sin rondas: vacío', () => {
    expect(siguienteRonda([], true)).toEqual({ tipo: 'vacio' })
  })
})

describe('configuración', () => {
  it('lee el jsonb de la base y completa lo que falta', () => {
    expect(normalizarConfigPlayoff({ cruce: '1_vs_ultimo', activo: true, mejor_de: 3, clasifican: null, siembra_de: null, tercer_puesto: true, mejor_de_final: 5 }))
      .toEqual({ activo: true, siembra_de: null, clasifican: null, cruce: '1_vs_ultimo', tercer_puesto: true, mejor_de: 3, mejor_de_final: 5 })
    expect(normalizarConfigPlayoff(null)).toBeNull()
    expect(normalizarConfigPlayoff({})).toMatchObject({ activo: true, tercer_puesto: true, mejor_de: 3, mejor_de_final: 3 })
  })
})
