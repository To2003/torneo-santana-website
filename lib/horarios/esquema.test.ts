import { describe, expect, it } from 'vitest'
import { ajustarAlDia, calcularJornadas, diaDeLaSemana, fechasDeFilas, fechaCortaConDia, nombreDia, normalizarHora, type HorarioTorneo } from './esquema'

// dia_semana es ISO, como en la base: 1 = lunes … 6 = sábado, 7 = domingo
const LUN = 1
const SAB = 6
const DOM = 7

describe('fechas', () => {
  it('sabe qué día cae (9/1/2027 es sábado)', () => {
    expect(diaDeLaSemana('2027-01-09')).toBe(SAB)
    expect(diaDeLaSemana('2027-01-10')).toBe(DOM)
    expect(fechaCortaConDia('2027-01-09')).toBe('sáb 9/1')
  })

  it('domingo es 7 y lunes es 1 (extract(isodow)); no hay día 0', () => {
    expect(diaDeLaSemana('2027-01-17')).toBe(DOM)
    expect(diaDeLaSemana('2027-01-11')).toBe(LUN)
    expect(nombreDia(DOM)).toBe('domingo')
    expect(nombreDia(LUN)).toBe('lunes')
    expect(nombreDia(SAB)).toBe('sábado')
  })

  it('si la fecha no cae en el día, sugiere la más cercana', () => {
    expect(ajustarAlDia('2027-01-09', SAB)).toEqual({ cae: true, sugerida: '2027-01-09' })
    // jueves 7/1 → el sábado 9/1 está a 2 días; el anterior, a 5
    expect(ajustarAlDia('2027-01-07', SAB)).toEqual({ cae: false, sugerida: '2027-01-09' })
    // lunes 11/1 → el domingo 10/1 está a 1 día
    expect(ajustarAlDia('2027-01-11', DOM)).toEqual({ cae: false, sugerida: '2027-01-10' })
    // sábado 16/1 → el domingo 17/1 está a 1 día (para adelante)
    expect(ajustarAlDia('2027-01-16', DOM)).toEqual({ cae: false, sugerida: '2027-01-17' })
    expect(ajustarAlDia('2027-01-17', DOM)).toEqual({ cae: true, sugerida: '2027-01-17' })
    // domingo 17/1 → el lunes 18/1
    expect(ajustarAlDia('2027-01-17', LUN)).toEqual({ cae: false, sugerida: '2027-01-18' })
  })

  it('normaliza la hora', () => {
    expect(normalizarHora('13:30')).toBe('13:30')
    expect(normalizarHora('9.00')).toBe('09:00')
    expect(normalizarHora('1330')).toBe('13:30')
    expect(normalizarHora('25:00')).toBeNull()
    expect(normalizarHora('tarde')).toBeNull()
  })
})

describe('calcularJornadas (ejemplo del Verano 2027 del manual)', () => {
  const masculino: HorarioTorneo[] = [
    { dia_semana: SAB, hora: '13:30', lugar: null, frecuencia: 'quincenal', desde_el: '2027-01-09' },
    { dia_semana: DOM, hora: '13:30', lugar: null, frecuencia: 'quincenal', desde_el: '2027-01-17' },
  ]
  const femenino: HorarioTorneo[] = [
    { dia_semana: DOM, hora: '13:30', lugar: null, frecuencia: 'quincenal', desde_el: '2027-01-10' },
    { dia_semana: SAB, hora: '13:30', lugar: null, frecuencia: 'quincenal', desde_el: '2027-01-16' },
  ]

  it('masculino: sáb 9, dom 17, sáb 23, dom 31 de enero…', () => {
    expect(calcularJornadas(masculino, '2027-01-01', 6).map(j => j.dia)).toEqual([
      '2027-01-09', '2027-01-17', '2027-01-23', '2027-01-31', '2027-02-06', '2027-02-14',
    ])
  })

  it('femenino: dom 10, sáb 16, dom 24, sáb 30…: nunca el mismo día que el masculino', () => {
    const f = calcularJornadas(femenino, '2027-01-01', 6).map(j => j.dia)
    expect(f).toEqual(['2027-01-10', '2027-01-16', '2027-01-24', '2027-01-30', '2027-02-07', '2027-02-13'])
    const m = new Set(calcularJornadas(masculino, '2027-01-01', 6).map(j => j.dia))
    expect(f.some(d => m.has(d))).toBe(false)
  })

  it('todas las semanas, sin fecha de inicio', () => {
    const r = calcularJornadas([{ dia_semana: DOM, hora: '14:00', lugar: 'Tigre', frecuencia: 'semanal', desde_el: null }], '2027-01-01', 3)
    expect(r).toEqual([
      { dia: '2027-01-03', hora: '14:00', lugar: 'Tigre' },
      { dia: '2027-01-10', hora: '14:00', lugar: 'Tigre' },
      { dia: '2027-01-17', hora: '14:00', lugar: 'Tigre' },
    ])
  })

  it('domingo todas las semanas (dia_semana 7), desde un sábado', () => {
    expect(calcularJornadas([{ dia_semana: DOM, hora: '10:00', lugar: null, frecuencia: 'semanal', desde_el: null }], '2027-01-02', 2).map(j => j.dia))
      .toEqual(['2027-01-03', '2027-01-10'])
  })

  it('dos horarios iguales no duplican la jornada', () => {
    const fila: HorarioTorneo = { dia_semana: SAB, hora: '13:30', lugar: null, frecuencia: 'semanal', desde_el: null }
    expect(calcularJornadas([fila, { ...fila }], '2027-01-01', 3).map(j => j.dia)).toEqual(['2027-01-02', '2027-01-09', '2027-01-16'])
  })

  it('semana por medio sin "a partir de" no inventa nada', () => {
    expect(calcularJornadas([{ dia_semana: SAB, hora: '13:30', lugar: null, frecuencia: 'quincenal', desde_el: null }], '2027-01-01', 3)).toEqual([])
  })
})

describe('fechasDeFilas', () => {
  it('toma la primera fecha de cada fila, sea texto u objeto', () => {
    expect(fechasDeFilas(['2027-01-09', { numero: 2, fecha: '2027-01-17' }, { otra: 3 }, null])).toEqual(['2027-01-09', '2027-01-17'])
    expect(fechasDeFilas(null)).toEqual([])
  })
})
