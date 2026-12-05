'use server'

import { ejecutar, ErrorParaUsuario, sinError, type Resultado } from '@/lib/admin/servidor'
import { validarMarcador } from '@/lib/admin/marcador'

// Acciones de la carga de fecha. El rol "resultados" puede usarlas todas.

export async function guardarResultado(entrada: {
  partidoId: number
  local: number | null
  visitante: number | null
  mvpId: number | null
}): Promise<Resultado> {
  return ejecutar('resultados', async sb => {
    // La fase define si se admite el mejor de 5 (playoff)
    const partido = sinError(await sb
      .from('partidos')
      .select('id, visitante_id, fecha:fechas(fase)')
      .eq('id', entrada.partidoId)
      .single()) as unknown as { visitante_id: number | null; fecha: { fase: string | null } | null }

    if (partido.visitante_id === null) throw new ErrorParaUsuario('Ese equipo queda libre: no lleva resultado.')

    const v = validarMarcador({ local: entrada.local, visitante: entrada.visitante }, partido.fecha?.fase ?? 'regular')
    if (v.estado === 'invalido') throw new ErrorParaUsuario(v.motivo)
    if (v.estado === 'incompleto') throw new ErrorParaUsuario('Falta cargar los sets de uno de los dos equipos.')

    sinError(await sb
      .from('partidos')
      .update({
        sets_local: v.estado === 'vacio' ? null : entrada.local,
        sets_visit: v.estado === 'vacio' ? null : entrada.visitante,
        mvp_id: entrada.mvpId,
      })
      .eq('id', entrada.partidoId))
    return null
  })
}

export async function guardarVideoFecha(fechaId: number, link: string): Promise<Resultado> {
  return ejecutar('resultados', async sb => {
    const limpio = link.trim()
    if (limpio && !/^https?:\/\/\S+$/i.test(limpio)) throw new ErrorParaUsuario('El link tiene que empezar con https://')
    // Un video por fecha: se guarda en todos sus partidos (el sitio toma el primero)
    sinError(await sb
      .from('partidos')
      .update({ link_video: limpio || null })
      .eq('fecha_id', fechaId)
      .not('visitante_id', 'is', null))
    return null
  })
}

export async function cambiarEstadoFecha(fechaId: number, cerrar: boolean): Promise<Resultado> {
  return ejecutar('resultados', async sb => {
    sinError(await sb
      .from('fechas')
      .update({ estado: cerrar ? 'cerrada' : 'abierta' })
      .eq('id', fechaId))
    return null
  })
}
