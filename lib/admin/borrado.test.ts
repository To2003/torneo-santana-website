import { describe, expect, it } from 'vitest'
import { normalizarInfoBorrado } from './borrado'

describe('normalizarInfoBorrado', () => {
  it('lee un objeto con cantidades y herederos con nombre', () => {
    const r = normalizarInfoBorrado({
      fechas: 14, partidos_jugados: 50, inscripciones: 16, sanciones: 1, palmares: 0, cargos: 3, pagos: 0,
      torneos_que_heredan: [{ id: 3, nombre: 'Copa de Oro 2026' }, { id: 4, nombre: 'Copa de Plata 2026' }],
    })
    expect(r.items.map(i => `${i.cantidad} ${i.etiqueta}`)).toEqual([
      '14 fechas', '50 partidos jugados', '16 equipos inscriptos', '1 sanción', '3 cuotas',
    ])
    expect(r.herederos).toEqual(['Copa de Oro 2026', 'Copa de Plata 2026'])
    expect(r.tienePagos).toBe(false)
  })

  it('marca que tiene pagos y acepta una fila en array o texto JSON', () => {
    expect(normalizarInfoBorrado([{ pagos: 2 }]).tienePagos).toBe(true)
    expect(normalizarInfoBorrado('{"pagos": 1, "fechas": 1}').items.map(i => i.etiqueta)).toEqual(['fecha', 'pago'])
  })

  it('claves desconocidas se muestran legibles y lo vacío no rompe', () => {
    expect(normalizarInfoBorrado({ horarios_cargados: 2 }).items[0].etiqueta).toBe('horarios cargados')
    expect(normalizarInfoBorrado(null)).toEqual({ items: [], herederos: [], tienePagos: false })
    expect(normalizarInfoBorrado({ torneos_que_heredan: [] }).herederos).toEqual([])
  })
})
