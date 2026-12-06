import { describe, expect, it } from 'vitest'
import {
  armarCuenta, estadoComprobante, etiquetaMetodo, fechaCorta, normalizarCargos, normalizarComprobantes,
  normalizarDatosPago, normalizarPagos, rutaDentroDelBucket,
} from './esquema'

// Las formas exactas de las funciones de 12-etapa2.sql
describe('cargos_por_token', () => {
  it('cargo_id, torneo, concepto, periodo, monto, vence_el, pagado, saldo (numeric como texto)', () => {
    const cargos = normalizarCargos([
      { cargo_id: 1, torneo: 'Verano 2027', concepto: 'Cuota', periodo: 'Fecha 9', monto: '25000.00', vence_el: '2026-11-30', pagado: '25000.00', saldo: '0.00' },
      { cargo_id: 2, torneo: 'Verano 2027', concepto: null, periodo: 'Fecha 10', monto: 25000, vence_el: null, pagado: 10000, saldo: 15000 },
    ])
    expect(cargos).toEqual([
      { id: 1, torneo: 'Verano 2027', detalle: 'Cuota · Fecha 9', vence: '2026-11-30', monto: 25000, pagado: 25000, pendiente: 0 },
      { id: 2, torneo: 'Verano 2027', detalle: 'Fecha 10', vence: undefined, monto: 25000, pagado: 10000, pendiente: 15000 },
    ])
    expect(armarCuenta(cargos, [])).toMatchObject({ saldo: 15000, pagado: 35000 })
  })
  it('sin filas o con algo raro: vacío', () => {
    expect(normalizarCargos([])).toEqual([])
    expect(normalizarCargos(null)).toEqual([])
    expect(armarCuenta([], [])).toMatchObject({ saldo: 0, pagado: 0, cargos: [], pagos: [] })
  })
})

describe('pagos_por_token', () => {
  it('fecha, metodo, monto, periodo', () => {
    expect(normalizarPagos([{ fecha: '2026-11-18', metodo: 'efectivo', monto: '10000.00', periodo: 'Fecha 9' }]))
      .toEqual([{ fecha: '2026-11-18', metodo: 'Efectivo', monto: 10000, periodo: 'Fecha 9' }])
  })
})

describe('comprobantes_por_token', () => {
  it('id, monto, metodo, fecha_pago, estado, motivo_rechazo, creado_en', () => {
    expect(normalizarComprobantes([
      { id: 5, monto: '50000.00', metodo: 'transferencia', fecha_pago: '2026-12-01', estado: 'pendiente', motivo_rechazo: null, creado_en: '2026-12-01T20:00:00Z' },
      { id: 6, monto: 25000, metodo: 'mercado_pago', fecha_pago: null, estado: 'rechazado', motivo_rechazo: 'No se ve el monto', creado_en: '2026-11-20T10:00:00Z' },
    ])).toEqual([
      { id: 5, fecha: '2026-12-01', monto: 50000, metodo: 'Transferencia', estado: 'pendiente', motivo: undefined },
      { id: 6, fecha: '2026-11-20T10:00:00Z', monto: 25000, metodo: 'Mercado Pago', estado: 'rechazado', motivo: 'No se ve el monto' },
    ])
  })
  it('estados y métodos del check de la tabla', () => {
    expect(estadoComprobante('aprobado')).toBe('aprobado')
    expect(estadoComprobante('rechazado')).toBe('rechazado')
    expect(estadoComprobante('pendiente')).toBe('pendiente')
    expect(estadoComprobante(null)).toBe('pendiente')
    expect(etiquetaMetodo('otro')).toBe('Otro')
    expect(etiquetaMetodo(null)).toBe('—')
  })
})

describe('datos_pago_por_token', () => {
  it('el jsonb de config_privada.datos_pago; vacíos quedan sin definir', () => {
    expect(normalizarDatosPago({ alias: 'torneo.santana', cbu: '', titular: 'Chris', efectivo_donde: 'Maestro Santana 335, Tigre', efectivo_cuando: 'Domingos desde las 13:30', mercado_pago_link: '', whatsapp: '' }))
      .toEqual({ alias: 'torneo.santana', cbu: undefined, titular: 'Chris', efectivo_donde: 'Maestro Santana 335, Tigre', efectivo_cuando: 'Domingos desde las 13:30', whatsapp: undefined })
  })
  it('token inválido: la función devuelve null', () => {
    expect(normalizarDatosPago(null)).toEqual({ alias: undefined, cbu: undefined, titular: undefined, efectivo_donde: undefined, efectivo_cuando: undefined, whatsapp: undefined })
  })
})

describe('otros', () => {
  it('ruta dentro del bucket', () => {
    expect(rutaDentroDelBucket('comprobantes/abc/x.jpg')).toBe('abc/x.jpg')
    expect(rutaDentroDelBucket('abc/x.jpg')).toBe('abc/x.jpg')
  })
  it('fecha corta', () => {
    expect(fechaCorta('2026-11-16')).toBe('16/11/2026')
    expect(fechaCorta(undefined)).toBe('')
  })
})
