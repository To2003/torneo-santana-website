'use server'

import { ejecutar, ErrorParaUsuario, sinError, type Resultado } from '@/lib/admin/servidor'
import { CRUCE_1_VS_ULTIMO, normalizarConfigPlayoff, type ConfigPlayoff } from '@/lib/fixture/playoff'

// La configuración del playoff vive en torneos.playoff (jsonb, SQL 13).
// null = el torneo no tiene playoff.
export async function guardarPlayoff(torneoId: number, config: ConfigPlayoff | null): Promise<Resultado> {
  return ejecutar('admin', async sb => {
    let valor: ConfigPlayoff | null = null
    if (config) {
      valor = normalizarConfigPlayoff(config)!
      if (valor.cruce !== CRUCE_1_VS_ULTIMO) throw new ErrorParaUsuario('Por ahora el cruce es 1 contra el último.')
      if (config.clasifican !== null && (!Number.isInteger(config.clasifican) || config.clasifican < 2)) {
        throw new ErrorParaUsuario('Clasifican al menos 2 equipos (o todos).')
      }
      if (valor.siembra_de !== null && valor.siembra_de !== torneoId) {
        const [{ data: este }, { data: otro }] = await Promise.all([
          sb.from('torneos').select('grupo').eq('id', torneoId).maybeSingle(),
          sb.from('torneos').select('grupo').eq('id', valor.siembra_de).maybeSingle(),
        ])
        if (!otro) throw new ErrorParaUsuario('El torneo que arma la llave ya no existe.')
        if ((otro as { grupo: string }).grupo !== (este as { grupo: string } | null)?.grupo) {
          throw new ErrorParaUsuario('Las posiciones que arman la llave tienen que ser de un torneo del mismo grupo.')
        }
      }
      if (valor.siembra_de === torneoId) valor.siembra_de = null
    }
    sinError(await sb.from('torneos').update({ playoff: valor }).eq('id', torneoId))
    return null
  })
}
