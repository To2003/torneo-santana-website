'use server'

import { ejecutar, ErrorParaUsuario, sinError, type Resultado } from '@/lib/admin/servidor'

export interface DatosEquipo {
  nombre: string
  color: string | null
  activo: boolean
  // Ruta en Storage con el bucket adelante ("escudos/x.jpg"). undefined = no cambia
  escudo_url?: string | null
}

function limpiar(d: DatosEquipo) {
  if (!d.nombre.trim()) throw new ErrorParaUsuario('Falta el nombre del equipo.')
  if (d.escudo_url && !/^escudos\/[a-z0-9._-]+$/i.test(d.escudo_url)) throw new ErrorParaUsuario('La ruta del escudo no es válida.')
  const fila: Record<string, unknown> = { nombre: d.nombre.trim(), color: d.color || null, activo: d.activo }
  if (d.escudo_url !== undefined) fila.escudo_url = d.escudo_url
  return fila
}

export async function crearEquipo(d: DatosEquipo): Promise<Resultado> {
  return ejecutar('admin', async sb => {
    sinError(await sb.from('equipos').insert(limpiar(d)))
    return null
  }, { contexto: { duplicado: 'Ya hay un equipo con ese nombre.' } })
}

export async function editarEquipo(id: number, d: DatosEquipo): Promise<Resultado> {
  return ejecutar('admin', async sb => {
    sinError(await sb.from('equipos').update(limpiar(d)).eq('id', id))
    return null
  }, { contexto: { duplicado: 'Ya hay un equipo con ese nombre.' } })
}
