import { describe, expect, it } from 'vitest'
import { validarMarcador } from './marcador'

describe('validarMarcador', () => {
  it('acepta los cuatro resultados posibles al mejor de 3', () => {
    for (const [l, v] of [[2, 0], [2, 1], [1, 2], [0, 2]]) {
      expect(validarMarcador({ local: l, visitante: v })).toEqual({ estado: 'valido' })
    }
  })

  it('rechaza empates y marcadores imposibles en la fase regular', () => {
    expect(validarMarcador({ local: 1, visitante: 1 }).estado).toBe('invalido')
    expect(validarMarcador({ local: 2, visitante: 2 }).estado).toBe('invalido')
    expect(validarMarcador({ local: 3, visitante: 0 }).estado).toBe('invalido')
    expect(validarMarcador({ local: 1, visitante: 0 }).estado).toBe('invalido')
    expect(validarMarcador({ local: 0, visitante: 0 }).estado).toBe('invalido')
  })

  it('en playoff acepta también el mejor de 5 (las finales de 2026 fueron 3-0)', () => {
    expect(validarMarcador({ local: 3, visitante: 0 }, 'playoff')).toEqual({ estado: 'valido' })
    expect(validarMarcador({ local: 2, visitante: 3 }, 'playoff')).toEqual({ estado: 'valido' })
    expect(validarMarcador({ local: 2, visitante: 1 }, 'playoff')).toEqual({ estado: 'valido' })
    expect(validarMarcador({ local: 3, visitante: 3 }, 'playoff').estado).toBe('invalido')
    expect(validarMarcador({ local: 4, visitante: 0 }, 'playoff').estado).toBe('invalido')
  })

  it('distingue vacío e incompleto', () => {
    expect(validarMarcador({ local: null, visitante: null })).toEqual({ estado: 'vacio' })
    expect(validarMarcador({ local: 2, visitante: null })).toEqual({ estado: 'incompleto' })
  })

  it('el motivo se entiende', () => {
    const r = validarMarcador({ local: 1, visitante: 1 })
    expect(r.estado === 'invalido' && r.motivo).toMatch(/empate/)
  })
})
