// La parte de plata del esquema, según 12-etapa2.sql (comprobantes, cargos,
// pagos, funciones del link del capitán). Lo que el panel y la página del
// capitán necesitan saber de esas tablas está acá y en ningún otro lado.

// Métodos de pago. Mercado Pago queda en el esquema para más adelante, pero no
// se ofrece (SPEC-NOCHE: "sin Mercado Pago").
export const METODOS = [
  { valor: 'transferencia', etiqueta: 'Transferencia' },
  { valor: 'efectivo', etiqueta: 'Efectivo' },
] as const
export type Metodo = (typeof METODOS)[number]['valor']

// comprobantes.metodo y pagos.metodo: check ('transferencia','mercado_pago','efectivo','otro')
const ETIQUETA_METODO: Record<string, string> = {
  transferencia: 'Transferencia', efectivo: 'Efectivo', mercado_pago: 'Mercado Pago', otro: 'Otro',
}
export function etiquetaMetodo(valor: string | null | undefined): string {
  if (!valor) return '—'
  return ETIQUETA_METODO[valor] ?? valor
}

// comprobantes.estado: check ('pendiente','aprobado','rechazado')
export type EstadoComprobante = 'pendiente' | 'aprobado' | 'rechazado'
export function estadoComprobante(valor: string | null | undefined): EstadoComprobante {
  return valor === 'aprobado' || valor === 'rechazado' ? valor : 'pendiente'
}
export const ETIQUETA_ESTADO: Record<EstadoComprobante, string> = {
  pendiente: 'En revisión',
  aprobado: 'Aprobado',
  rechazado: 'Rechazado',
}

// Bucket privado de comprobantes. La ruta que se sube es "<token>/<uuid>.<ext>"
// (sin el nombre del bucket adelante): registrar_comprobante exige que
// p_archivo empiece con "<token>/" y la política de Storage, que la carpeta
// sea un token válido. Al leer se acepta también con "comprobantes/" adelante.
export const BUCKET_COMPROBANTES = 'comprobantes'
export function rutaDentroDelBucket(path: string): string {
  return path.replace(/^comprobantes\//, '')
}

// config_privada: clave donde se guardan los datos para pagar. El jsonb que
// cargó 12-etapa2.sql tiene: alias, cbu, titular, efectivo_donde,
// efectivo_cuando, mercado_pago_link (no se usa: sin Mercado Pago) y whatsapp.
export const CLAVE_DATOS_PAGO = 'datos_pago'
export interface DatosPago {
  alias?: string
  cbu?: string
  titular?: string
  efectivo_donde?: string
  efectivo_cuando?: string
  whatsapp?: string
}

// --- Lo que devuelven las funciones del link del capitán (12-etapa2.sql) ------

const num = (v: unknown): number => {
  const n = Number(v ?? 0)
  return Number.isFinite(n) ? n : 0
}
const txt = (v: unknown): string | undefined => (v === undefined || v === null || v === '' ? undefined : String(v))

// cargos_por_token(p_token): cargo_id, torneo, concepto, periodo, monto,
// vence_el, pagado, saldo (numeric llega como número o texto)
export interface FilaCargoToken {
  cargo_id: number; torneo: string | null; concepto: string | null; periodo: string | null
  monto: number | string; vence_el: string | null; pagado: number | string; saldo: number | string
}
export interface CargoCapitan {
  id: number
  torneo?: string
  detalle: string // "Cuota por fecha · Fecha 9"
  vence?: string
  monto: number
  pagado: number
  pendiente: number // saldo de este cargo
}
export function normalizarCargos(filas: unknown): CargoCapitan[] {
  if (!Array.isArray(filas)) return []
  return (filas as FilaCargoToken[]).map(f => ({
    id: num(f.cargo_id),
    torneo: txt(f.torneo),
    detalle: [txt(f.concepto), txt(f.periodo)].filter(Boolean).join(' · ') || 'Cuota',
    vence: txt(f.vence_el),
    monto: num(f.monto),
    pagado: num(f.pagado),
    pendiente: num(f.saldo),
  }))
}

// pagos_por_token(p_token): fecha, metodo, monto, periodo
export interface FilaPagoToken { fecha: string | null; metodo: string | null; monto: number | string; periodo: string | null }
export interface PagoCapitan { fecha?: string; metodo: string; monto: number; periodo?: string }
export function normalizarPagos(filas: unknown): PagoCapitan[] {
  if (!Array.isArray(filas)) return []
  return (filas as FilaPagoToken[]).map(f => ({ fecha: txt(f.fecha), metodo: etiquetaMetodo(f.metodo), monto: num(f.monto), periodo: txt(f.periodo) }))
}

export interface CuentaCapitan {
  equipo?: string
  torneo?: string
  saldo: number // lo que se debe hoy: suma de los saldos de las cuotas
  pagado: number
  cargos: CargoCapitan[]
  pagos: PagoCapitan[]
}
export function armarCuenta(cargos: CargoCapitan[], pagos: PagoCapitan[], equipo?: string, torneo?: string): CuentaCapitan {
  return {
    equipo, torneo, cargos, pagos,
    saldo: cargos.reduce((a, c) => a + Math.max(0, c.pendiente), 0),
    pagado: cargos.reduce((a, c) => a + c.pagado, 0),
  }
}

// comprobantes_por_token(p_token): id, monto, metodo, fecha_pago, estado,
// motivo_rechazo, creado_en (los 30 más nuevos)
export interface FilaComprobanteToken {
  id: number; monto: number | string; metodo: string; fecha_pago: string | null
  estado: string; motivo_rechazo: string | null; creado_en: string
}
export interface ComprobanteCapitan {
  id: number
  fecha?: string
  monto: number
  metodo: string
  estado: EstadoComprobante
  motivo?: string
}
export function normalizarComprobantes(filas: unknown): ComprobanteCapitan[] {
  if (!Array.isArray(filas)) return []
  return (filas as FilaComprobanteToken[]).map(f => ({
    id: num(f.id),
    fecha: txt(f.fecha_pago) ?? txt(f.creado_en),
    monto: num(f.monto),
    metodo: etiquetaMetodo(f.metodo),
    estado: estadoComprobante(f.estado),
    motivo: txt(f.motivo_rechazo),
  }))
}

// datos_pago_por_token(p_token): el jsonb de config_privada.datos_pago (o null)
export function normalizarDatosPago(valor: unknown): DatosPago {
  const f = valor && typeof valor === 'object' && !Array.isArray(valor) ? (valor as Record<string, unknown>) : {}
  return {
    alias: txt(f.alias),
    cbu: txt(f.cbu),
    titular: txt(f.titular),
    efectivo_donde: txt(f.efectivo_donde),
    efectivo_cuando: txt(f.efectivo_cuando),
    whatsapp: txt(f.whatsapp),
  }
}

// Formato de fecha corto en castellano: "16/11/2026"
export function fechaCorta(valor: string | undefined): string {
  if (!valor) return ''
  const d = new Date(valor.length === 10 ? `${valor}T12:00:00` : valor)
  return Number.isNaN(d.getTime()) ? valor : d.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' })
}
