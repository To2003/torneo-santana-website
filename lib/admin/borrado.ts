// Lo que devuelve info_borrado_torneo(p_id), pasado a algo que se pueda
// mostrar. La forma exacta no se pudo leer con la clave anon (la función es
// solo para admins), así que se acepta cualquier objeto: cada número es "algo
// que se pierde" y los nombres conocidos tienen su etiqueta en castellano.

export interface InfoBorrado {
  // Lo que se pierde, con cantidad > 0, en el orden de ETIQUETAS
  items: { clave: string; etiqueta: string; cantidad: number }[]
  // Torneos que arrastran los puntos de este (dejan de hacerlo)
  herederos: string[]
  // Si tiene pagos o cobros, la base no deja borrarlo
  tienePagos: boolean
}

const ETIQUETAS: Record<string, [string, string]> = {
  fechas: ['fecha', 'fechas'],
  partidos: ['partido', 'partidos'],
  partidos_jugados: ['partido jugado', 'partidos jugados'],
  partidos_con_resultado: ['partido jugado', 'partidos jugados'],
  inscripciones: ['equipo inscripto', 'equipos inscriptos'],
  equipos: ['equipo inscripto', 'equipos inscriptos'],
  plantel: ['jugador en la lista de buena fe', 'jugadores en la lista de buena fe'],
  sanciones: ['sanción', 'sanciones'],
  palmares: ['campeón cargado', 'campeones cargados'],
  campeones: ['campeón cargado', 'campeones cargados'],
  cargos: ['cuota', 'cuotas'],
  cuotas: ['cuota', 'cuotas'],
  pagos: ['pago', 'pagos'],
  gastos: ['gasto', 'gastos'],
  horarios: ['horario', 'horarios'],
}

const CLAVES_PAGOS = ['pagos', 'pagos_aplicados', 'cobros']

function humanizar(clave: string, cantidad: number): string {
  const conocida = ETIQUETAS[clave]
  if (conocida) return conocida[cantidad === 1 ? 0 : 1]
  return clave.replace(/_/g, ' ')
}

function nombresDe(valor: unknown): string[] {
  if (!Array.isArray(valor)) return typeof valor === 'string' && valor.trim() ? [valor.trim()] : []
  return valor.map(v => {
    if (typeof v === 'string') return v
    if (v && typeof v === 'object') {
      const o = v as Record<string, unknown>
      return String(o.nombre ?? o.name ?? o.torneo ?? o.id ?? '')
    }
    return String(v ?? '')
  }).filter(Boolean)
}

export function normalizarInfoBorrado(datos: unknown): InfoBorrado {
  // La función puede devolver un objeto, una fila (array de un objeto) o JSON en texto
  let o: unknown = datos
  if (typeof o === 'string') { try { o = JSON.parse(o) } catch { o = {} } }
  if (Array.isArray(o)) o = o[0] ?? {}
  if (!o || typeof o !== 'object') o = {}
  const obj = o as Record<string, unknown>

  const items: InfoBorrado['items'] = []
  let herederos: string[] = []
  let tienePagos = false
  for (const [clave, valor] of Object.entries(obj)) {
    if (/hered/.test(clave)) { herederos = nombresDe(valor); continue }
    const cantidad = typeof valor === 'number' ? valor : typeof valor === 'string' && /^\d+$/.test(valor) ? Number(valor) : NaN
    if (Number.isFinite(cantidad)) {
      if (CLAVES_PAGOS.includes(clave) && cantidad > 0) tienePagos = true
      if (cantidad > 0 && !/^(id|torneo_id|p_id)$/.test(clave)) items.push({ clave, etiqueta: humanizar(clave, cantidad), cantidad })
    } else if (typeof valor === 'boolean' && /pago/.test(clave)) {
      tienePagos = tienePagos || valor
    }
  }
  const orden = Object.keys(ETIQUETAS)
  items.sort((a, b) => (orden.indexOf(a.clave) + 1 || 99) - (orden.indexOf(b.clave) + 1 || 99))
  return { items, herederos, tienePagos }
}
