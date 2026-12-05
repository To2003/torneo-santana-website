'use server'

import type { SupabaseClient } from '@supabase/supabase-js'
import { ejecutar, ErrorParaUsuario, sinError, type Resultado } from '@/lib/admin/servidor'

export interface DatosJugador {
  nombre: string
  apodo: string
  numero: number | null
  activo: boolean
}

function limpiar(d: DatosJugador) {
  if (!d.nombre.trim()) throw new ErrorParaUsuario('Falta el nombre y apellido.')
  if (d.numero !== null && (!Number.isInteger(d.numero) || d.numero < 0 || d.numero > 999)) throw new ErrorParaUsuario('El número de camiseta tiene que ser un número entero.')
  return { nombre: d.nombre.trim(), apodo: d.apodo.trim() || null, numero: d.numero, activo: d.activo }
}

// Busca en qué equipo de la misma zona está el jugador, para decirlo con nombre
async function equipoEnLaZona(sb: SupabaseClient, torneoId: number, zona: string, jugadorId: number): Promise<string | null> {
  const filas = sinError(await sb
    .from('plantel')
    .select('equipo:equipos(nombre)')
    .eq('torneo_id', torneoId)
    .eq('zona', zona)
    .eq('jugador_id', jugadorId)
    .limit(1)) as unknown as { equipo: { nombre: string } | null }[]
  return filas[0]?.equipo?.nombre ?? null
}

async function agregarAlPlantel(sb: SupabaseClient, torneoId: number, equipoId: number, jugadorId: number) {
  const insc = sinError(await sb.from('inscripciones').select('zona').eq('torneo_id', torneoId).eq('equipo_id', equipoId).maybeSingle()) as { zona: string } | null
  if (!insc) throw new ErrorParaUsuario('Ese equipo no está inscripto en este torneo.')

  // La regla: un jugador puede estar en dos equipos solo si son de zonas distintas
  const ya = await equipoEnLaZona(sb, torneoId, insc.zona, jugadorId)
  if (ya) throw new ErrorParaUsuario(`Ya está en ${ya}, que es de la misma zona`)

  const res = await sb.from('plantel').insert({ torneo_id: torneoId, equipo_id: equipoId, zona: insc.zona, jugador_id: jugadorId })
  if (res.error) {
    // Si otro lo cargó al mismo tiempo, la base lo frena: se arma el mismo mensaje
    if (res.error.code === '23505') {
      const otro = await equipoEnLaZona(sb, torneoId, insc.zona, jugadorId)
      throw new ErrorParaUsuario(otro ? `Ya está en ${otro}, que es de la misma zona` : 'Ese jugador ya está en otro equipo de la misma zona.')
    }
    throw res.error
  }
}

export async function crearJugador(d: DatosJugador, torneoId: number | null, equipoId: number | null): Promise<Resultado> {
  return ejecutar('admin', async sb => {
    const j = sinError(await sb.from('jugadores').insert(limpiar(d)).select('id').single()) as { id: number }
    if (torneoId !== null && equipoId !== null) await agregarAlPlantel(sb, torneoId, equipoId, j.id)
    return null
  })
}

export async function editarJugador(id: number, d: DatosJugador): Promise<Resultado> {
  return ejecutar('admin', async sb => {
    sinError(await sb.from('jugadores').update(limpiar(d)).eq('id', id))
    return null
  })
}

export async function sumarAEquipo(torneoId: number, jugadorId: number, equipoId: number): Promise<Resultado> {
  return ejecutar('admin', async sb => {
    await agregarAlPlantel(sb, torneoId, equipoId, jugadorId)
    return null
  })
}

export async function quitarDeEquipo(plantelId: number): Promise<Resultado> {
  return ejecutar('admin', async sb => {
    sinError(await sb.from('plantel').delete().eq('id', plantelId))
    return null
  })
}
