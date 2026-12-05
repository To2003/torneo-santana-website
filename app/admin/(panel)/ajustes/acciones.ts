'use server'

import { ejecutar, ErrorParaUsuario, sinError, type Resultado } from '@/lib/admin/servidor'
import { validarTextosSitio, type TextosSitio } from '@/lib/sitio'

// Claves de config que se pueden cambiar desde Ajustes (lista cerrada)
const CLAVES = new Set([
  'seccion_tienda', 'seccion_instagram', 'seccion_sanciones', 'seccion_playoffs', 'seccion_palmares',
  'fuente_tienda', 'fuente_instagram', 'horarios_fecha', 'ascensos_descensos', 'sitio',
])

export async function guardarConfig(clave: string, valor: unknown): Promise<Resultado> {
  return ejecutar('admin', async sb => {
    if (!CLAVES.has(clave)) throw new ErrorParaUsuario('Ese ajuste no se puede cambiar desde acá.')
    if (clave.startsWith('fuente_') && valor !== 'sheet' && valor !== 'db') throw new ErrorParaUsuario('La fuente tiene que ser "sheet" o "db".')
    if (clave.startsWith('seccion_') && typeof valor !== 'boolean') throw new ErrorParaUsuario('El interruptor tiene que ser prendido o apagado.')
    if (clave === 'sitio') {
      const t = valor as TextosSitio
      const error = validarTextosSitio(t)
      if (error) throw new ErrorParaUsuario(error)
      valor = { ...t, reglas: t.reglas.map(r => r.trim()).filter(Boolean), maps_url: t.maps_url?.trim() || null, reglamento_url: t.reglamento_url?.trim() || null }
    }
    sinError(await sb.from('config').upsert({ clave, valor }, { onConflict: 'clave' }))
    return null
  })
}

export async function guardarPuntaje(torneoId: number, p: { pts_g20: number; pts_g21: number; pts_p12: number; pts_p02: number }): Promise<Resultado> {
  return ejecutar('admin', async sb => {
    for (const v of Object.values(p)) if (!Number.isInteger(v) || v < 0) throw new ErrorParaUsuario('El puntaje tiene que ser un número entero, cero o más.')
    sinError(await sb.from('torneos').update(p).eq('id', torneoId))
    return null
  })
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// El usuario de Auth lo crea Toto en el dashboard de Supabase; acá solo se
// vincula su id con un nombre y un rol.
export async function vincularAdmin(userId: string, nombre: string, rol: string): Promise<Resultado> {
  return ejecutar('admin', async sb => {
    if (!UUID.test(userId.trim())) throw new ErrorParaUsuario('El id del usuario tiene la forma 1b2c3d4e-…: copialo de Supabase → Authentication → Users.')
    if (!nombre.trim()) throw new ErrorParaUsuario('Poné un nombre para reconocerlo.')
    if (rol !== 'admin' && rol !== 'resultados') throw new ErrorParaUsuario('Elegí el permiso.')
    sinError(await sb.from('admins').insert({ user_id: userId.trim(), nombre: nombre.trim(), rol }))
    return null
  }, { contexto: { duplicado: 'Ese usuario ya entra al panel.' }, refrescar: false })
}

export async function cambiarRolAdmin(userId: string, rol: string): Promise<Resultado> {
  return ejecutar('admin', async (sb, yo) => {
    if (rol !== 'admin' && rol !== 'resultados') throw new ErrorParaUsuario('Elegí el permiso.')
    if (userId === yo.userId && rol !== 'admin') throw new ErrorParaUsuario('No podés sacarte el permiso de administrador a vos mismo.')
    sinError(await sb.from('admins').update({ rol }).eq('user_id', userId))
    return null
  }, { refrescar: false })
}

export async function quitarAdmin(userId: string): Promise<Resultado> {
  return ejecutar('admin', async (sb, yo) => {
    if (userId === yo.userId) throw new ErrorParaUsuario('No podés sacarte del panel a vos mismo.')
    sinError(await sb.from('admins').delete().eq('user_id', userId))
    return null
  }, { refrescar: false })
}
