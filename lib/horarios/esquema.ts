// Días y horarios por torneo (13-ajustes-sitio.sql: tabla horarios_torneo).
//
// Según el SQL:
//  - dia_semana es ISO: 1 = lunes … 6 = sábado, 7 = domingo (check 1–7; la
//    base exige que desde_el caiga en ese día con extract(isodow)).
//  - frecuencia: 'semanal' (todas las semanas) o 'quincenal' (semana por
//    medio, contando desde desde_el, que es obligatorio en ese caso).
//  - hora: texto "HH:MM".
// El panel igual compara su cálculo con el de jornadas_entre() y avisa si no
// coinciden.

// Nombres por día de JavaScript (getUTCDay: 0 = domingo), solo para mostrar fechas
export const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'] as const
export const DIAS_CORTOS = ['DOM', 'LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB'] as const

// Los valores de dia_semana de la base (ISO), en orden de lunes a domingo
export const DIAS_ISO = [1, 2, 3, 4, 5, 6, 7] as const
export const isoDeJs = (dia: number) => (dia === 0 ? 7 : dia)
export const nombreDia = (diaIso: number) => DIAS[diaIso % 7] ?? ''

export const FRECUENCIA_SEMANAL = 'semanal'
export const FRECUENCIA_QUINCENAL = 'quincenal'
export const FRECUENCIAS = [
  { valor: FRECUENCIA_SEMANAL, nombre: 'Todas las semanas' },
  { valor: FRECUENCIA_QUINCENAL, nombre: 'Semana por medio' },
] as const

export const CATEGORIAS = [
  { valor: 'mixto', nombre: 'Mixto' },
  { valor: 'masculino', nombre: 'Masculino' },
  { valor: 'femenino', nombre: 'Femenino' },
] as const

export function nombreCategoria(c: string | null | undefined): string {
  return CATEGORIAS.find(x => x.valor === c)?.nombre ?? 'Mixto'
}

export interface HorarioTorneo {
  id?: number
  torneo_id?: number
  dia_semana: number
  hora: string // "13:30"
  lugar: string | null // vacío = el lugar por defecto (config.horarios_fecha.lugar)
  frecuencia: string
  desde_el: string | null // "2027-01-09": primer día de juego si es semana por medio
  hasta_el?: string | null
  nota?: string | null
}

export interface Jornada {
  dia: string // "2027-01-09"
  hora: string
  lugar: string | null
  torneo_id: number | null
  torneo: string | null
  categoria: string | null
  fecha_numero: number | null
  nota: string | null
}

// --- Fechas sin husos horarios: todo en "AAAA-MM-DD" y aritmética en UTC -------

const DIA_MS = 86400000
const aFecha = (iso: string) => new Date(`${iso.slice(0, 10)}T12:00:00Z`)
const aIso = (d: Date) => d.toISOString().slice(0, 10)

// Día de la semana ISO (1 = lunes … 7 = domingo), como extract(isodow)
export function diaDeLaSemana(iso: string): number {
  return isoDeJs(aFecha(iso).getUTCDay())
}

export function sumarDias(iso: string, dias: number): string {
  return aIso(new Date(aFecha(iso).getTime() + dias * DIA_MS))
}

// "Semana por medio a partir de" tiene que caer en ese día de la semana. Si no
// cae, la más cercana que sí (a igual distancia, la siguiente).
export function ajustarAlDia(iso: string, dia: number): { cae: boolean; sugerida: string } {
  const actual = diaDeLaSemana(iso)
  if (actual === dia) return { cae: true, sugerida: iso }
  const adelante = (((dia - actual) % 7) + 7) % 7
  const atras = 7 - adelante
  return { cae: false, sugerida: sumarDias(iso, adelante <= atras ? adelante : -atras) }
}

// Los próximos días de juego de un torneo según sus horarios, desde `desde`
// (incluido). Solo para la vista previa del panel: el sitio usa la función de
// la base (proximas_jornadas / jornadas_entre).
export function calcularJornadas(horarios: HorarioTorneo[], desde: string, cuantas: number, tope = 120): { dia: string; hora: string; lugar: string | null }[] {
  const salida: { dia: string; hora: string; lugar: string | null }[] = []
  for (let i = 0; i < tope && salida.length < cuantas; i++) {
    const dia = sumarDias(desde, i)
    const dow = diaDeLaSemana(dia)
    for (const h of horarios) {
      if (h.dia_semana !== dow) continue
      if (h.desde_el && dia < h.desde_el) continue
      if (h.hasta_el && dia > h.hasta_el) continue
      if (h.frecuencia === FRECUENCIA_QUINCENAL) {
        // Sin "a partir de" no se sabe qué semana toca: no se adivina
        if (!h.desde_el) continue
        const semanas = Math.round((aFecha(dia).getTime() - aFecha(h.desde_el).getTime()) / (7 * DIA_MS))
        if (semanas % 2 !== 0) continue
      }
      // Dos horarios iguales el mismo día son una sola jornada
      if (!salida.some(x => x.dia === dia && x.hora === h.hora)) salida.push({ dia, hora: h.hora, lugar: h.lugar })
    }
  }
  return salida.sort((a, b) => (a.dia + a.hora).localeCompare(b.dia + b.hora)).slice(0, cuantas)
}

// "sáb 9/1"
export function fechaCortaConDia(iso: string): string {
  const d = aFecha(iso)
  return `${DIAS[d.getUTCDay()].slice(0, 3)} ${d.getUTCDate()}/${d.getUTCMonth() + 1}`
}

// La hora como la guarda el panel: "13:30" (acepta "13.30", "1330", "9:00")
export function normalizarHora(texto: string): string | null {
  const m = texto.trim().match(/^(\d{1,2})[:.h]?(\d{2})$/)
  if (!m) return null
  const h = Number(m[1])
  const min = Number(m[2])
  if (h > 23 || min > 59) return null
  return `${String(h).padStart(2, '0')}:${m[2]}`
}

// fechas_sugeridas(p_torneo, p_cuantas, p_desde) devuelve filas cuyas columnas
// no se pudieron leer: se toma el primer valor con forma de fecha de cada fila.
export function fechasDeFilas(filas: unknown): string[] {
  if (!Array.isArray(filas)) return []
  const esFecha = (v: unknown) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}/.test(v)
  return filas.map(f => {
    if (esFecha(f)) return (f as string).slice(0, 10)
    if (f && typeof f === 'object') {
      const v = Object.values(f as Record<string, unknown>).find(esFecha)
      return v ? (v as string).slice(0, 10) : null
    }
    return null
  }).filter((x): x is string => !!x)
}
