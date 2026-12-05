'use server'

import { ejecutar, ErrorParaUsuario, sinError, type Resultado } from '@/lib/admin/servidor'

export interface DatosProducto {
  nombre: string
  tipo: string
  precio: number
  descripcion: string
  imagen_url?: string | null
  talles: string
  colores: string
  activo: boolean
  orden: number
}

export async function guardarProducto(id: number | null, d: DatosProducto): Promise<Resultado> {
  return ejecutar('admin', async sb => {
    if (!d.nombre.trim()) throw new ErrorParaUsuario('Falta el nombre del producto.')
    if (!Number.isFinite(d.precio) || d.precio < 0) throw new ErrorParaUsuario('El precio tiene que ser un número.')
    if (d.imagen_url && !/^productos\/[a-z0-9._-]+$/i.test(d.imagen_url)) throw new ErrorParaUsuario('La ruta de la imagen no es válida.')
    const fila: Record<string, unknown> = {
      nombre: d.nombre.trim(), tipo: d.tipo.trim() || null, precio: d.precio, descripcion: d.descripcion.trim() || null,
      talles: d.talles.trim() || null, colores: d.colores.trim() || null, activo: d.activo, orden: d.orden || 0,
    }
    if (d.imagen_url !== undefined) fila.imagen_url = d.imagen_url
    if (id) sinError(await sb.from('productos').update(fila).eq('id', id))
    else sinError(await sb.from('productos').insert(fila))
    return null
  })
}

export async function cambiarActivoProducto(id: number, activo: boolean): Promise<Resultado> {
  return ejecutar('admin', async sb => {
    sinError(await sb.from('productos').update({ activo }).eq('id', id))
    return null
  })
}

export async function quitarProducto(id: number): Promise<Resultado> {
  return ejecutar('admin', async sb => {
    sinError(await sb.from('productos').delete().eq('id', id))
    return null
  })
}

export interface DatosPost { imagen_url?: string | null; link: string; texto: string; activo: boolean; orden: number }

export async function guardarPost(id: number | null, d: DatosPost): Promise<Resultado> {
  return ejecutar('admin', async sb => {
    const link = d.link.trim()
    if (link && !/^https?:\/\/\S+$/i.test(link)) throw new ErrorParaUsuario('El link tiene que empezar con https://')
    if (!id && !d.imagen_url) throw new ErrorParaUsuario('Subí la imagen del posteo.')
    if (d.imagen_url && !/^instagram\/[a-z0-9._-]+$/i.test(d.imagen_url)) throw new ErrorParaUsuario('La ruta de la imagen no es válida.')
    const fila: Record<string, unknown> = { link: link || null, texto: d.texto.trim() || null, activo: d.activo, orden: d.orden || 0 }
    if (d.imagen_url !== undefined) fila.imagen_url = d.imagen_url
    if (id) sinError(await sb.from('instagram').update(fila).eq('id', id))
    else sinError(await sb.from('instagram').insert(fila))
    return null
  })
}

export async function quitarPost(id: number): Promise<Resultado> {
  return ejecutar('admin', async sb => {
    sinError(await sb.from('instagram').delete().eq('id', id))
    return null
  })
}
