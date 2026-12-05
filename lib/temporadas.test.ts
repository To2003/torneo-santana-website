import { describe, expect, it } from 'vitest'
import { elegirTemporada, resumirTemporadas, temporadaPara, temporadaQueArranca, type ConteoTorneo, type TorneoParaElegir } from './temporadas'

// Temporada 2026 terminada: torneos visibles, no activos, con datos
const T2026: TorneoParaElegir[] = [
  { id: 2, grupo: 'Temporada 2026', temporada: 2026, activo: false, visible: true, creado_en: '2026-03-01' },
  { id: 3, grupo: 'Temporada 2026', temporada: 2026, activo: false, visible: true, creado_en: '2026-09-01' },
  { id: 4, grupo: 'Temporada 2026', temporada: 2026, activo: false, visible: true, creado_en: '2026-09-01' },
]
const C2026: ConteoTorneo[] = [
  { torneoId: 2, partidos: 49, jugados: 49, inscripciones: 15 },
  { torneoId: 3, partidos: 28, jugados: 28, inscripciones: 8 },
  { torneoId: 4, partidos: 21, jugados: 21, inscripciones: 7 },
]
const verano = (activo: boolean, visible = true): TorneoParaElegir =>
  ({ id: 10, grupo: 'Verano 2027', temporada: 2027, activo, visible, creado_en: '2026-12-05' })

const elegir = (torneos: TorneoParaElegir[], conteos: ConteoTorneo[]) => elegirTemporada(resumirTemporadas(torneos, conteos))

describe('qué temporada muestra el sitio por defecto', () => {
  it('2026 con datos + 2027 visible vacío (el bug): sigue 2026', () => {
    const temporadas = resumirTemporadas([...T2026, verano(false)], C2026)
    expect(elegirTemporada(temporadas)).toBe('Temporada 2026')
    // 2027 aparece en el selector (es la más reciente) y es la que "arranca"
    expect(temporadas.map(t => t.grupo)).toEqual(['Verano 2027', 'Temporada 2026'])
    expect(temporadaQueArranca(temporadas)?.grupo).toBe('Verano 2027')
  })

  it('2027 activo pero vacío (sin fechas ni equipos): sigue 2026', () => {
    expect(elegir([...T2026, verano(true)], C2026)).toBe('Temporada 2026')
  })

  it('2027 activo con equipos inscriptos (todavía sin partidos): 2027, y "arranca"', () => {
    const conteos = [...C2026, { torneoId: 10, partidos: 0, jugados: 0, inscripciones: 8 }]
    const temporadas = resumirTemporadas([...T2026, verano(true)], conteos)
    expect(elegirTemporada(temporadas)).toBe('Verano 2027')
    expect(temporadaQueArranca(temporadas)?.grupo).toBe('Verano 2027')
    // /fixture necesita partidos: no queda vacía, muestra 2026
    expect(temporadaPara(temporadas, null, 'partidos')).toBe('Temporada 2026')
    expect(temporadaPara(temporadas, null, 'inscripciones')).toBe('Verano 2027')
  })

  it('2027 activo con partidos: 2027, y ya no "arranca"', () => {
    const conteos = [...C2026, { torneoId: 10, partidos: 28, jugados: 0, inscripciones: 8 }]
    const temporadas = resumirTemporadas([...T2026, verano(true)], conteos)
    expect(elegirTemporada(temporadas)).toBe('Verano 2027')
    expect(temporadaPara(temporadas, null, 'partidos')).toBe('Verano 2027')
    expect(temporadaQueArranca(temporadas)).toBeNull()
  })

  it('todo oculto: nada que mostrar', () => {
    const ocultos = [...T2026, verano(true)].map(t => ({ ...t, visible: false }))
    const temporadas = resumirTemporadas(ocultos, C2026)
    expect(temporadas).toEqual([])
    expect(elegirTemporada(temporadas)).toBeNull()
    expect(temporadaPara(temporadas, 'Temporada 2026')).toBeNull()
    expect(temporadaQueArranca(temporadas)).toBeNull()
  })

  it('un torneo oculto no cuenta, aunque tenga datos', () => {
    const conteos = [...C2026, { torneoId: 10, partidos: 28, jugados: 10, inscripciones: 8 }]
    expect(elegir([...T2026, verano(true, false)], conteos)).toBe('Temporada 2026')
  })

  it('la temporada pedida en la URL manda si es visible; si no, la por defecto', () => {
    const temporadas = resumirTemporadas([...T2026, verano(false)], C2026)
    expect(temporadaPara(temporadas, 'Verano 2027', 'partidos')).toBe('Verano 2027')
    expect(temporadaPara(temporadas, 'Temporada 1999')).toBe('Temporada 2026')
  })

  it('sin ningún resultado cargado en ninguna temporada (y nada en juego): null', () => {
    expect(elegir([verano(false)], [])).toBeNull()
  })
})
