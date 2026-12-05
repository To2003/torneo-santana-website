'use server'

import type { SupabaseClient } from '@supabase/supabase-js'
import { ejecutar, ErrorParaUsuario, sinError, type Resultado } from '@/lib/admin/servidor'
import { CATEGORIAS, diaDeLaSemana, nombreDia, FRECUENCIAS, FRECUENCIA_QUINCENAL, normalizarHora, type HorarioTorneo, type Jornada } from '@/lib/horarios/esquema'

// --- Torneos ------------------------------------------------------------------------

export interface DatosTorneo {
  nombre: string
  temporada: number
  grupo: string
  tipo: 'liga' | 'eliminacion'
  orden: number
  hereda_de: number | null
  pts_g20: number
  pts_g21: number
  pts_p12: number
  pts_p02: number
  activo: boolean
  visible: boolean
  categoria: string
}

function validarTorneo(d: DatosTorneo) {
  if (!d.nombre.trim()) throw new ErrorParaUsuario('Ponele un nombre al torneo.')
  if (!d.grupo.trim()) throw new ErrorParaUsuario('Elegí con qué otros torneos se muestra (el grupo).')
  if (!Number.isInteger(d.temporada) || d.temporada < 2000 || d.temporada > 2100) throw new ErrorParaUsuario('La temporada tiene que ser un año, por ejemplo 2027.')
  if (!Number.isInteger(d.orden) || d.orden < 1) throw new ErrorParaUsuario('El orden empieza en 1 (la fase que arranca).')
  if (!CATEGORIAS.some(c => c.valor === d.categoria)) throw new ErrorParaUsuario('Elegí la categoría: mixto, masculino o femenino.')
  for (const k of ['pts_g20', 'pts_g21', 'pts_p12', 'pts_p02'] as const) {
    if (!Number.isInteger(d[k]) || d[k] < 0) throw new ErrorParaUsuario('El puntaje tiene que ser un número entero, cero o más.')
  }
}

function limpiarTorneo(d: DatosTorneo) {
  return { ...d, nombre: d.nombre.trim(), grupo: d.grupo.trim() }
}

export async function crearTorneo(d: DatosTorneo, horarios: HorarioTorneo[] = []): Promise<Resultado<number>> {
  return ejecutar('admin', async sb => {
    validarTorneo(d)
    const filas = validarHorarios(horarios)
    const fila = sinError(await sb.from('torneos').insert(limpiarTorneo(d)).select('id').single()) as { id: number }
    await reemplazarHorarios(sb, fila.id, filas)
    return fila.id
  }, { contexto: { duplicado: 'Ya hay un torneo con ese nombre.' } })
}

export async function editarTorneo(id: number, d: DatosTorneo, horarios?: HorarioTorneo[]): Promise<Resultado> {
  return ejecutar('admin', async sb => {
    validarTorneo(d)
    if (d.hereda_de === id) throw new ErrorParaUsuario('Un torneo no puede arrastrar los puntos de sí mismo.')
    const filas = horarios ? validarHorarios(horarios) : null
    sinError(await sb.from('torneos').update(limpiarTorneo(d)).eq('id', id))
    if (filas) await reemplazarHorarios(sb, id, filas)
    return null
  }, { contexto: { duplicado: 'Ya hay un torneo con ese nombre.' } })
}

// --- Días y horarios del torneo (T5) ---------------------------------------------------

function validarHorarios(horarios: HorarioTorneo[]) {
  return horarios.map((h, i) => {
    const n = `Horario ${i + 1}`
    if (!Number.isInteger(h.dia_semana) || h.dia_semana < 1 || h.dia_semana > 7) throw new ErrorParaUsuario(`${n}: elegí el día.`)
    const hora = normalizarHora(h.hora)
    if (!hora) throw new ErrorParaUsuario(`${n}: la hora tiene que ser como 13:30.`)
    if (!FRECUENCIAS.some(f => f.valor === h.frecuencia)) throw new ErrorParaUsuario(`${n}: elegí cada cuánto se juega.`)
    if (h.frecuencia === FRECUENCIA_QUINCENAL) {
      if (!h.desde_el) throw new ErrorParaUsuario(`${n}: si es semana por medio, poné a partir de qué fecha.`)
      if (diaDeLaSemana(h.desde_el) !== h.dia_semana) throw new ErrorParaUsuario(`${n}: la fecha de arranque tiene que ser un ${nombreDia(h.dia_semana)}.`)
    }
    return { dia_semana: h.dia_semana, hora, lugar: h.lugar?.trim() || null, frecuencia: h.frecuencia, desde_el: h.desde_el || null, hasta_el: h.hasta_el || null, nota: h.nota?.trim() || null }
  })
}

// Se reemplazan todos los horarios del torneo por los del formulario
async function reemplazarHorarios(sb: SupabaseClient, torneoId: number, filas: ReturnType<typeof validarHorarios>) {
  sinError(await sb.from('horarios_torneo').delete().eq('torneo_id', torneoId))
  if (filas.length) sinError(await sb.from('horarios_torneo').insert(filas.map(f => ({ ...f, torneo_id: torneoId }))))
}

// Los días de juego que calcula la base para un torneo (vista previa del panel)
export async function jornadasDelTorneo(torneoId: number, desde: string, hasta: string): Promise<Resultado<Jornada[]>> {
  return ejecutar('admin', async sb => (sinError(await sb.rpc('jornadas_entre', { p_torneo: torneoId, p_desde: desde, p_hasta: hasta })) ?? []) as Jornada[], { lectura: true })
}

// Días sugeridos para las fechas nuevas del fixture
export async function fechasSugeridas(torneoId: number, cuantas: number, desde: string): Promise<Resultado<unknown>> {
  return ejecutar('admin', async sb => sinError(await sb.rpc('fechas_sugeridas', { p_torneo: torneoId, p_cuantas: cuantas, p_desde: desde })), { lectura: true })
}

// --- Borrar un torneo (T2): primero ver qué se pierde, después borrar -------------

export async function infoBorradoTorneo(id: number): Promise<Resultado<unknown>> {
  return ejecutar('admin', async sb => sinError(await sb.rpc('info_borrado_torneo', { p_id: id })), { lectura: true })
}

export async function borrarTorneo(id: number, nombreEscrito: string): Promise<Resultado> {
  return ejecutar('admin', async sb => {
    // Defensa extra: la confirmación con el nombre también se revisa acá
    const { data } = await sb.from('torneos').select('nombre').eq('id', id).maybeSingle()
    if (!data) throw new ErrorParaUsuario('Ese torneo ya no existe.')
    if ((data as { nombre: string }).nombre.trim().toLowerCase() !== nombreEscrito.trim().toLowerCase()) {
      throw new ErrorParaUsuario('El nombre escrito no coincide con el del torneo.')
    }
    // Si tiene pagos, la función lo rechaza con su propio mensaje (P0001): se muestra tal cual
    sinError(await sb.rpc('borrar_torneo', { p_id: id }))
    return null
  }, { contexto: { enUso: 'No se puede borrar: tiene datos que se usan en otro lado (por ejemplo pagos). Podés ocultarlo del sitio.' } })
}

export async function cambiarBanderaTorneo(id: number, bandera: 'activo' | 'visible', valor: boolean): Promise<Resultado> {
  return ejecutar('admin', async sb => {
    sinError(await sb.from('torneos').update({ [bandera]: valor }).eq('id', id))
    return null
  })
}

// --- Inscripciones -------------------------------------------------------------------

function zonaLimpia(zona: string) {
  const z = zona.trim()
  return z === '' ? '-' : z
}

export async function inscribirEquipo(torneoId: number, equipoId: number, zona: string): Promise<Resultado> {
  return ejecutar('admin', async sb => {
    const ya = sinError(await sb.from('inscripciones').select('id').eq('torneo_id', torneoId).eq('equipo_id', equipoId)) as unknown[]
    if (ya.length) throw new ErrorParaUsuario('Ese equipo ya está inscripto en este torneo.')
    sinError(await sb.from('inscripciones').insert({ torneo_id: torneoId, equipo_id: equipoId, zona: zonaLimpia(zona) }))
    return null
  })
}

export async function crearEquipoEInscribir(torneoId: number, nombre: string, color: string, zona: string): Promise<Resultado> {
  return ejecutar('admin', async sb => {
    if (!nombre.trim()) throw new ErrorParaUsuario('Falta el nombre del equipo.')
    const equipo = sinError(await sb.from('equipos').insert({ nombre: nombre.trim(), color: color || null, activo: true }).select('id').single()) as { id: number }
    sinError(await sb.from('inscripciones').insert({ torneo_id: torneoId, equipo_id: equipo.id, zona: zonaLimpia(zona) }))
    return null
  }, { contexto: { duplicado: 'Ya hay un equipo con ese nombre.' } })
}

export async function cambiarZonaInscripcion(inscripcionId: number, zona: string): Promise<Resultado> {
  return ejecutar('admin', async sb => {
    sinError(await sb.from('inscripciones').update({ zona: zonaLimpia(zona) }).eq('id', inscripcionId))
    return null
  })
}

export async function quitarInscripcion(inscripcionId: number): Promise<Resultado> {
  return ejecutar('admin', async sb => {
    sinError(await sb.from('inscripciones').delete().eq('id', inscripcionId))
    return null
  }, { contexto: { enUso: 'No se puede sacar: el equipo ya tiene partidos o plantel cargado en este torneo.' } })
}

// --- Armar copas desde una clasificación ---------------------------------------------
//
// Los N mejores de cada zona (por v_posiciones.posicion) van a la Copa de Oro y
// el resto a la de Plata. También se copia el plantel de cada equipo (el
// plantel es por torneo). No se duplica nada que ya exista.
//
// Las copas van sin zona ("-"), como están cargadas las de 2026: v_posiciones
// arma una tabla por zona, y la copa es una sola tabla. La zona de origen de
// cada equipo sigue en la clasificación (de ahí la toma el generador de copa
// para cruzar solo contra la otra zona).

export async function armarCopas(origenId: number, mejores: number, oroId: number, plataId: number): Promise<Resultado<{ oro: number; plata: number }>> {
  return ejecutar('admin', async sb => {
    if (!Number.isInteger(mejores) || mejores < 1) throw new ErrorParaUsuario('La cantidad por zona tiene que ser 1 o más.')
    if (oroId === plataId) throw new ErrorParaUsuario('Elegí dos torneos distintos para Oro y Plata.')

    const tabla = sinError(await sb.from('v_posiciones').select('zona, equipo_id, posicion').eq('torneo_id', origenId).order('zona').order('posicion')) as { zona: string; equipo_id: number; posicion: number }[]
    if (tabla.length === 0) throw new ErrorParaUsuario('La clasificación todavía no tiene tabla.')

    const oro = tabla.filter(f => f.posicion <= mejores)
    const plata = tabla.filter(f => f.posicion > mejores)
    await inscribirConPlantel(sb, origenId, oroId, oro)
    await inscribirConPlantel(sb, origenId, plataId, plata)
    return { oro: oro.length, plata: plata.length }
  })
}

async function inscribirConPlantel(sb: SupabaseClient, origenId: number, destinoId: number, filas: { zona: string; equipo_id: number }[]) {
  if (filas.length === 0) return
  const existentes = sinError(await sb.from('inscripciones').select('equipo_id').eq('torneo_id', destinoId)) as { equipo_id: number }[]
  const ya = new Set(existentes.map(e => e.equipo_id))
  const nuevas = filas.filter(f => !ya.has(f.equipo_id)).map(f => ({ torneo_id: destinoId, equipo_id: f.equipo_id, zona: '-' }))
  if (nuevas.length) sinError(await sb.from('inscripciones').insert(nuevas))

  const equipos = filas.map(f => f.equipo_id)
  const plantelOrigen = sinError(await sb.from('plantel').select('equipo_id, zona, jugador_id').eq('torneo_id', origenId).in('equipo_id', equipos)) as { equipo_id: number; zona: string; jugador_id: number }[]
  const plantelDestino = sinError(await sb.from('plantel').select('jugador_id').eq('torneo_id', destinoId)) as { jugador_id: number }[]
  // Un jugador va una sola vez por copa (la regla única es torneo + zona + jugador,
  // y en la copa la zona es "-"): si estaba en dos equipos, queda en el primero
  const yaJ = new Set(plantelDestino.map(p => p.jugador_id))
  const nuevosJ = []
  for (const p of plantelOrigen) {
    if (yaJ.has(p.jugador_id)) continue
    yaJ.add(p.jugador_id)
    nuevosJ.push({ torneo_id: destinoId, equipo_id: p.equipo_id, zona: '-', jugador_id: p.jugador_id })
  }
  if (nuevosJ.length) sinError(await sb.from('plantel').insert(nuevosJ))
}

// --- Fixture --------------------------------------------------------------------------
//
// Guarda el fixture que se armó (generado o editado) en un solo paso:
//  1. si se pidió reemplazar, borra las fechas de esa fase (y sus partidos),
//  2. crea las fechas nuevas y actualiza las que cambiaron de número,
//  3. borra los partidos quitados (nunca uno con resultado), actualiza los que
//     cambiaron e inserta los nuevos.
// Supabase no tiene transacciones desde el cliente: si algo falla a mitad de
// camino, se deshacen las fechas recién creadas.

export interface PartidoEditado {
  id?: number
  local: number
  visitante: number | null
  horario: string | null
}

export interface FechaEditada {
  id?: number
  numero: number
  // Día de juego (fechas.dia): sugerido por fechas_sugeridas, editable
  dia?: string | null
  partidos: PartidoEditado[]
}

export async function guardarFixture(entrada: {
  torneoId: number
  fase: 'regular' | 'playoff'
  fechas: FechaEditada[]
  partidosQuitados: number[]
  reemplazar: boolean
}): Promise<Resultado<{ fechas: number; partidos: number }>> {
  return ejecutar('admin', async sb => {
    const { torneoId, fase, fechas, partidosQuitados, reemplazar } = entrada
    validarFixture(fechas)

    if (reemplazar) {
      const viejas = sinError(await sb.from('fechas').select('id').eq('torneo_id', torneoId).eq('fase', fase)) as { id: number }[]
      if (viejas.length) {
        const ids = viejas.map(f => f.id)
        sinError(await sb.from('partidos').delete().in('fecha_id', ids))
        sinError(await sb.from('fechas').delete().in('id', ids))
      }
    }

    if (partidosQuitados.length) {
      const conResultado = sinError(await sb.from('partidos').select('id').in('id', partidosQuitados).not('sets_local', 'is', null)) as unknown[]
      if (conResultado.length) throw new ErrorParaUsuario('No se puede quitar un partido que ya tiene resultado. Borrá primero el resultado en Carga de fecha.')
      sinError(await sb.from('partidos').delete().in('id', partidosQuitados))
    }

    const creadas: number[] = []
    try {
      let totalPartidos = 0
      for (const f of fechas) {
        let fechaId = reemplazar ? undefined : f.id
        if (fechaId === undefined) {
          const nueva = sinError(await sb.from('fechas').insert({ torneo_id: torneoId, numero: f.numero, fase, dia: f.dia || null }).select('id').single()) as { id: number }
          fechaId = nueva.id
          creadas.push(fechaId)
        } else {
          sinError(await sb.from('fechas').update(f.dia !== undefined ? { numero: f.numero, dia: f.dia || null } : { numero: f.numero }).eq('id', fechaId))
        }

        const nuevos = []
        for (const [i, p] of f.partidos.entries()) {
          const fila = { fecha_id: fechaId, local_id: p.local, visitante_id: p.visitante, horario: p.visitante === null ? null : p.horario || null, orden: i + 1 }
          if (p.id !== undefined && !reemplazar) sinError(await sb.from('partidos').update(fila).eq('id', p.id))
          else nuevos.push(fila)
        }
        if (nuevos.length) sinError(await sb.from('partidos').insert(nuevos))
        totalPartidos += f.partidos.length
      }
      return { fechas: fechas.length, partidos: totalPartidos }
    } catch (error) {
      if (creadas.length) {
        await sb.from('partidos').delete().in('fecha_id', creadas)
        await sb.from('fechas').delete().in('id', creadas)
      }
      throw error
    }
  })
}

function validarFixture(fechas: FechaEditada[]) {
  const numeros = new Set<number>()
  for (const f of fechas) {
    if (!Number.isInteger(f.numero) || f.numero < 1) throw new ErrorParaUsuario('Cada fecha tiene que tener un número, desde 1.')
    if (f.dia && !/^\d{4}-\d{2}-\d{2}$/.test(f.dia)) throw new ErrorParaUsuario(`Fecha ${f.numero}: el día no es una fecha válida.`)
    if (numeros.has(f.numero)) throw new ErrorParaUsuario(`La fecha ${f.numero} está repetida.`)
    numeros.add(f.numero)
    const jugando = new Set<number>()
    for (const p of f.partidos) {
      if (p.visitante !== null && p.local === p.visitante) throw new ErrorParaUsuario(`Fecha ${f.numero}: un equipo no puede jugar contra sí mismo.`)
      for (const e of p.visitante === null ? [p.local] : [p.local, p.visitante]) {
        if (jugando.has(e)) throw new ErrorParaUsuario(`Fecha ${f.numero}: hay un equipo que aparece dos veces.`)
        jugando.add(e)
      }
      if (p.horario && !/^\d{1,2}:\d{2}$/.test(p.horario)) throw new ErrorParaUsuario(`Fecha ${f.numero}: el horario tiene que ser como 14:00.`)
    }
  }
}

// --- Palmarés --------------------------------------------------------------------------

export async function guardarPalmares(torneoId: number, podio: { puesto: number; equipoId: number | null }[]): Promise<Resultado> {
  return ejecutar('admin', async sb => {
    const elegidos = podio.filter(p => p.equipoId !== null).map(p => p.equipoId)
    if (new Set(elegidos).size !== elegidos.length) throw new ErrorParaUsuario('Un mismo equipo no puede estar en dos puestos.')
    sinError(await sb.from('palmares').delete().eq('torneo_id', torneoId))
    const filas = podio.filter(p => p.equipoId !== null).map(p => ({ torneo_id: torneoId, equipo_id: p.equipoId, puesto: p.puesto }))
    if (filas.length) sinError(await sb.from('palmares').insert(filas))
    return null
  })
}
