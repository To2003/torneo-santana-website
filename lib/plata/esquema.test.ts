import { describe, expect, it } from 'vitest'
import {
  estadoComprobante, etiquetaMetodo, fechaCorta, normalizarComprobantes, normalizarCuenta,
  normalizarDatosPago, rutaDentroDelBucket,
} from './esquema'

describe('normalizarCuenta', () => {
  it('forma resumen (como v_cuenta_equipos), una fila por torneo', () => {
    const c = normalizarCuenta([
      { torneo_id: 2, equipo_id: 11, equipo: 'Alter', cargado: 100000, pagado: 75000, saldo: 25000 },
      { torneo_id: 3, equipo_id: 11, equipo: 'Alter', cargado: 50000, pagado: 0, saldo: 50000 },
    ])
    expect(c).toMatchObject({ equipo: 'Alter', equipoId: 11, saldo: 75000, pagado: 75000, cargos: [] })
  })

  it('forma por cargo: arma la lista de lo que se debe', () => {
    const c = normalizarCuenta([
      { equipo: 'Alter', cargo_id: 1, concepto: 'Cuota', periodo: 'Fecha 9', monto: 25000, pagado: 25000, saldo: 0, vence_el: '2026-11-30' },
      { equipo: 'Alter', cargo_id: 2, concepto: 'Cuota', periodo: 'Fecha 10', monto: 25000, pagado: 0, saldo: 25000 },
    ])
    expect(c.saldo).toBe(25000)
    expect(c.cargos).toEqual([
      { id: 1, detalle: 'Cuota · Fecha 9', vence: '2026-11-30', monto: 25000, pendiente: 0 },
      { id: 2, detalle: 'Cuota · Fecha 10', vence: undefined, monto: 25000, pendiente: 25000 },
    ])
  })

  it('por cargo sin saldo explícito: monto menos pagado', () => {
    expect(normalizarCuenta([{ periodo: 'Fecha 1', monto: 1000, pagado: 400 }]).saldo).toBe(600)
  })

  it('vacío o raro no rompe', () => {
    expect(normalizarCuenta([])).toEqual({ saldo: 0, cargos: [] })
    expect(normalizarCuenta(null)).toEqual({ saldo: 0, cargos: [] })
    expect(normalizarCuenta({ saldo: '1500.50' }).saldo).toBe(1500.5)
  })
})

describe('comprobantes', () => {
  it('normaliza estado, método y motivo', () => {
    expect(normalizarComprobantes([
      { id: 5, fecha_pago: '2026-12-01', monto: 50000, metodo: 'transferencia', estado: 'pendiente' },
      { id: 6, creado_en: '2026-11-20T10:00:00Z', monto: '25000', metodo: 'efectivo', estado: 'rechazado', motivo_rechazo: 'No se ve el monto' },
    ])).toEqual([
      { id: 5, fecha: '2026-12-01', monto: 50000, metodo: 'Transferencia', estado: 'pendiente', motivo: undefined },
      { id: 6, fecha: '2026-11-20T10:00:00Z', monto: 25000, metodo: 'Efectivo', estado: 'rechazado', motivo: 'No se ve el monto' },
    ])
  })
  it('estados escritos de distintas formas', () => {
    expect(estadoComprobante('APROBADO')).toBe('aprobado')
    expect(estadoComprobante('aprobada')).toBe('aprobado')
    expect(estadoComprobante('rechazada')).toBe('rechazado')
    expect(estadoComprobante(null)).toBe('pendiente')
    expect(etiquetaMetodo('mercado_pago')).toBe('Mercado Pago')
  })
})

describe('datos de pago', () => {
  it('acepta las claves del panel y variantes', () => {
    expect(normalizarDatosPago({ alias: 'torneo.santana', cbu: '000', donde: 'La cancha' })).toMatchObject({ alias: 'torneo.santana', cbu: '000', efectivo_donde: 'La cancha' })
    expect(normalizarDatosPago({ datos_pago: { titular: 'Chris' } }).titular).toBe('Chris')
  })
  it('vacíos quedan sin definir (la página muestra "Consultá a la organización")', () => {
    expect(normalizarDatosPago({ alias: '', cbu: null })).toMatchObject({ alias: undefined, cbu: undefined })
    expect(normalizarDatosPago(null)).toEqual({})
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
