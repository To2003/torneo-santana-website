'use server'

import { ejecutar, ErrorParaUsuario, sinError, type Resultado } from '@/lib/admin/servidor'

export interface DatosSancion {
  torneoId: number
  equipoId: number
  jugadorId: number | null
  causa: string
  puntos: number
  fechasSusp: number
}

// La sanción es del equipo: el descuento se carga una vez, en el torneo donde
// pasó, y v_posiciones lo resta también en toda copa que herede de ese torneo.
export async function crearSancion(d: DatosSancion): Promise<Resultado> {
  return ejecutar('admin', async sb => {
    if (!d.causa.trim()) throw new ErrorParaUsuario('Falta la causa de la sanción.')
    if (!Number.isInteger(d.puntos) || d.puntos < 0) throw new ErrorParaUsuario('Los puntos tienen que ser un número entero, cero o más.')
    if (!Number.isInteger(d.fechasSusp) || d.fechasSusp < 0) throw new ErrorParaUsuario('Las fechas de suspensión tienen que ser un número entero, cero o más.')
    if (d.puntos === 0 && d.fechasSusp === 0) throw new ErrorParaUsuario('Una sanción sin puntos ni fechas de suspensión no tiene efecto.')
    sinError(await sb.from('sanciones').insert({
      torneo_id: d.torneoId, equipo_id: d.equipoId, jugador_id: d.jugadorId,
      causa: d.causa.trim(), puntos: d.puntos, fechas_susp: d.fechasSusp,
    }))
    return null
  })
}

export async function quitarSancion(id: number): Promise<Resultado> {
  return ejecutar('admin', async sb => {
    sinError(await sb.from('sanciones').delete().eq('id', id))
    return null
  })
}
