import { describe, expect, it } from 'vitest'
import { normalizarInfoBorrado } from './borrado'

describe('normalizarInfoBorrado (una fila de info_borrado_torneo)', () => {
  it('cantidades y herederos separados por coma', () => {
    const r = normalizarInfoBorrado([{
      fechas: 14, partidos_jugados: 50, inscripciones: 16, sanciones: 1, campeones: 0, cuotas: 3, pagos: 0,
      torneos_que_heredan: 'Copa de Oro 2026, Copa de Plata 2026',
    }])
    expect(r!.items.map(i => `${i.cantidad} ${i.etiqueta}`)).toEqual([
      '14 fechas', '50 partidos jugados', '16 equipos inscriptos', '1 sanción', '3 cuotas',
    ])
    expect(r!.herederos).toEqual(['Copa de Oro 2026', 'Copa de Plata 2026'])
    expect(r!.tienePagos).toBe(false)
  })

  it('con pagos (bigint como texto) y sin herederos', () => {
    const r = normalizarInfoBorrado([{ fechas: '2', partidos_jugados: '0', inscripciones: '0', sanciones: '0', campeones: '1', cuotas: '1', pagos: '2', torneos_que_heredan: null }])
    expect(r!.tienePagos).toBe(true)
    expect(r!.herederos).toEqual([])
    expect(r!.items.map(i => i.etiqueta)).toEqual(['fechas', 'campeón cargado', 'cuota', 'pagos'])
  })

  it('sin filas (no es admin pleno): null', () => {
    expect(normalizarInfoBorrado([])).toBeNull()
    expect(normalizarInfoBorrado(null)).toBeNull()
  })
})
