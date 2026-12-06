// Lo que devuelve info_borrado_torneo(p_id) (13-ajustes-sitio.sql): UNA fila
//   fechas, partidos_jugados, inscripciones, sanciones, campeones, cuotas,
//   pagos (bigint) y torneos_que_heredan (texto "A, B" o null).
// Si quien pregunta no es admin pleno, la función no devuelve filas.

export interface FilaInfoBorrado {
  fechas: number | string
  partidos_jugados: number | string
  inscripciones: number | string
  sanciones: number | string
  campeones: number | string
  cuotas: number | string
  pagos: number | string
  torneos_que_heredan: string | null
}

export interface InfoBorrado {
  // Lo que se pierde, con cantidad > 0, en este orden
  items: { clave: string; etiqueta: string; cantidad: number }[]
  // Torneos que arrastran los puntos de este (dejan de hacerlo)
  herederos: string[]
  // Con pagos, borrar_torneo lo rechaza: hay que ocultarlo
  tienePagos: boolean
}

const ETIQUETAS: [keyof FilaInfoBorrado, string, string][] = [
  ['fechas', 'fecha', 'fechas'],
  ['partidos_jugados', 'partido jugado', 'partidos jugados'],
  ['inscripciones', 'equipo inscripto', 'equipos inscriptos'],
  ['sanciones', 'sanción', 'sanciones'],
  ['campeones', 'campeón cargado', 'campeones cargados'],
  ['cuotas', 'cuota', 'cuotas'],
  ['pagos', 'pago', 'pagos'],
]

export function normalizarInfoBorrado(datos: unknown): InfoBorrado | null {
  // PostgREST devuelve la fila dentro de un array
  const fila = (Array.isArray(datos) ? datos[0] : datos) as Partial<FilaInfoBorrado> | undefined
  if (!fila || typeof fila !== 'object') return null
  const n = (v: unknown) => Number(v ?? 0) || 0
  const items = ETIQUETAS
    .map(([clave, uno, varios]) => ({ clave, cantidad: n(fila[clave]), etiqueta: n(fila[clave]) === 1 ? uno : varios }))
    .filter(i => i.cantidad > 0)
  const herederos = (fila.torneos_que_heredan ?? '').split(',').map(x => x.trim()).filter(Boolean)
  return { items, herederos, tienePagos: n(fila.pagos) > 0 }
}
