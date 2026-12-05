// Todo lo que el panel y la página del capitán ASUMEN sobre la parte de plata
// del esquema (12-etapa2.sql no estaba en el repo: ver docs/esquema-etapa2.md).
// Si algún valor no coincide con la base, se corrige acá y en ningún otro lado.

// Métodos de pago. Mercado Pago queda en el esquema para más adelante, pero no
// se ofrece (SPEC-NOCHE: "sin Mercado Pago").
export const METODOS = [
  { valor: 'transferencia', etiqueta: 'Transferencia' },
  { valor: 'efectivo', etiqueta: 'Efectivo' },
] as const
export type Metodo = (typeof METODOS)[number]['valor']

export function etiquetaMetodo(valor: string | null | undefined): string {
  if (!valor) return '—'
  const v = valor.toLowerCase().replace(/[\s_-]/g, '')
  if (v.includes('transf')) return 'Transferencia'
  if (v.includes('efect') || v.includes('cash')) return 'Efectivo'
  if (v.includes('mercado') || v === 'mp') return 'Mercado Pago'
  return valor
}

// Estado de un comprobante, tolerante a cómo esté escrito en la base
export type EstadoComprobante = 'pendiente' | 'aprobado' | 'rechazado'
export function estadoComprobante(valor: string | null | undefined): EstadoComprobante {
  const v = (valor ?? '').toLowerCase()
  if (v.startsWith('aprob') || v === 'ok' || v === 'aceptado') return 'aprobado'
  if (v.startsWith('rechaz')) return 'rechazado'
  return 'pendiente'
}
export const ETIQUETA_ESTADO: Record<EstadoComprobante, string> = {
  pendiente: 'En revisión',
  aprobado: 'Aprobado',
  rechazado: 'Rechazado',
}

// Bucket privado de comprobantes. La ruta que se sube es "<token>/<uuid>.<ext>"
// (sin el nombre del bucket adelante, como la describe SPEC-NOCHE F5). Al leer
// se acepta también con "comprobantes/" adelante, por las dudas.
export const BUCKET_COMPROBANTES = 'comprobantes'
export function rutaDentroDelBucket(path: string): string {
  return path.replace(/^comprobantes\//, '')
}

// config_privada: clave donde se guardan los datos para pagar
export const CLAVE_DATOS_PAGO = 'datos_pago'
export interface DatosPago {
  alias?: string
  cbu?: string
  titular?: string
  efectivo_donde?: string
  efectivo_cuando?: string
  whatsapp?: string
}

// --- Normalización de lo que devuelven las funciones del capitán --------------

type Fila = Record<string, unknown>

const primero = (f: Fila, claves: string[]): unknown => {
  for (const k of claves) if (f[k] !== undefined && f[k] !== null && f[k] !== '') return f[k]
  return undefined
}
const num = (v: unknown): number | undefined => {
  if (v === undefined || v === null || v === '') return undefined
  const n = Number(v)
  return Number.isFinite(n) ? n : undefined
}
const txt = (v: unknown): string | undefined => (v === undefined || v === null || v === '' ? undefined : String(v))

export interface CargoCapitan {
  id?: number
  detalle: string // "Fecha 9", "Inscripción"…
  vence?: string
  monto: number
  pendiente: number // lo que falta pagar de este cargo
}

export interface CuentaCapitan {
  equipo?: string
  equipoId?: number
  torneo?: string
  saldo: number // lo que se debe hoy (positivo = debe)
  pagado?: number
  cargos: CargoCapitan[] // vacío si la función devuelve solo un resumen
}

// cuenta_por_token devuelve filas. Se aceptan dos formas:
//  - resumen (como v_cuenta_equipos): cargado, pagado, saldo
//  - un renglón por cargo: periodo/concepto, monto, pagado/saldo
export function normalizarCuenta(filas: unknown): CuentaCapitan {
  const lista: Fila[] = Array.isArray(filas) ? (filas as Fila[]) : filas && typeof filas === 'object' ? [filas as Fila] : []
  const cuenta: CuentaCapitan = { saldo: 0, cargos: [] }
  if (lista.length === 0) return cuenta

  const f0 = lista[0]
  cuenta.equipo = txt(primero(f0, ['equipo', 'equipo_nombre', 'nombre_equipo']))
  cuenta.equipoId = num(primero(f0, ['equipo_id']))
  cuenta.torneo = txt(primero(f0, ['torneo', 'torneo_nombre']))

  const esPorCargo = lista.some(f => primero(f, ['cargo_id', 'periodo', 'concepto', 'concepto_nombre']) !== undefined)
  if (esPorCargo) {
    let pagadoTotal = 0
    for (const f of lista) {
      const monto = num(primero(f, ['monto', 'importe', 'cargado'])) ?? 0
      const pagado = num(primero(f, ['pagado', 'monto_pagado'])) ?? 0
      const pendiente = num(primero(f, ['saldo', 'pendiente', 'debe'])) ?? Math.max(0, monto - pagado)
      pagadoTotal += pagado
      cuenta.cargos.push({
        id: num(primero(f, ['cargo_id', 'id'])),
        detalle: [txt(primero(f, ['concepto', 'concepto_nombre'])), txt(primero(f, ['periodo']))].filter(Boolean).join(' · ') || 'Cargo',
        vence: txt(primero(f, ['vence_el', 'vence', 'vencimiento'])),
        monto,
        pendiente,
      })
    }
    cuenta.saldo = cuenta.cargos.reduce((a, c) => a + c.pendiente, 0)
    cuenta.pagado = pagadoTotal
    return cuenta
  }

  // Resumen: una fila por torneo (o una sola)
  cuenta.saldo = lista.reduce((a, f) => a + (num(primero(f, ['saldo', 'deuda'])) ?? 0), 0)
  const pagados = lista.map(f => num(primero(f, ['pagado'])))
  cuenta.pagado = pagados.some(p => p !== undefined) ? pagados.reduce<number>((a, p) => a + (p ?? 0), 0) : undefined
  return cuenta
}

export interface ComprobanteCapitan {
  id?: number
  fecha?: string
  monto: number
  metodo: string
  estado: EstadoComprobante
  motivo?: string
}

export function normalizarComprobantes(filas: unknown): ComprobanteCapitan[] {
  if (!Array.isArray(filas)) return []
  return (filas as Fila[]).map(f => ({
    id: num(primero(f, ['id', 'comprobante_id'])),
    fecha: txt(primero(f, ['fecha_pago', 'fecha', 'creado_en'])),
    monto: num(primero(f, ['monto', 'importe'])) ?? 0,
    metodo: etiquetaMetodo(txt(primero(f, ['metodo']))),
    estado: estadoComprobante(txt(primero(f, ['estado']))),
    motivo: txt(primero(f, ['motivo_rechazo', 'motivo'])),
  }))
}

export function normalizarDatosPago(valor: unknown): DatosPago {
  const f: Fila = valor && typeof valor === 'object' && !Array.isArray(valor) ? (valor as Fila) : {}
  // Si la función devuelve { datos_pago: {...} } o { datos: {...} }, se entra
  const base: Fila = (f.datos_pago && typeof f.datos_pago === 'object' ? f.datos_pago : f.datos && typeof f.datos === 'object' ? f.datos : f) as Fila
  return {
    alias: txt(primero(base, ['alias'])),
    cbu: txt(primero(base, ['cbu', 'cvu'])),
    titular: txt(primero(base, ['titular', 'nombre_titular'])),
    efectivo_donde: txt(primero(base, ['efectivo_donde', 'donde', 'lugar'])),
    efectivo_cuando: txt(primero(base, ['efectivo_cuando', 'cuando', 'horario'])),
    whatsapp: txt(primero(base, ['whatsapp', 'telefono'])),
  }
}

// Formato de fecha corto en castellano: "16/11/2026"
export function fechaCorta(valor: string | undefined): string {
  if (!valor) return ''
  const d = new Date(valor.length === 10 ? `${valor}T12:00:00` : valor)
  return Number.isNaN(d.getTime()) ? valor : d.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' })
}
