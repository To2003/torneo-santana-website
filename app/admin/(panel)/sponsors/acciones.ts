'use server'

import { ejecutar, ErrorParaUsuario, sinError, type Resultado } from '@/lib/admin/servidor'

export interface DatosSponsor {
  nombre: string
  nivel: 'vip' | 'banner' | 'tira'
  logo_url?: string | null // undefined = no cambia
  link: string
  texto: string
  boton: string // texto del botón de la tarjeta (vacío = "Visitar")
  desde: string | null
  hasta: string | null
  orden: number
  activo: boolean
}

function limpiar(d: DatosSponsor) {
  if (!d.nombre.trim()) throw new ErrorParaUsuario('Falta el nombre del sponsor.')
  if (!['vip', 'banner', 'tira'].includes(d.nivel)) throw new ErrorParaUsuario('Elegí dónde aparece.')
  const link = d.link.trim()
  if (link && !/^https?:\/\/\S+$/i.test(link)) throw new ErrorParaUsuario('El link tiene que empezar con https://')
  if (d.desde && d.hasta && d.hasta < d.desde) throw new ErrorParaUsuario('La fecha "hasta" es anterior a "desde".')
  if (d.logo_url && !/^sponsors\/[a-z0-9._-]+$/i.test(d.logo_url)) throw new ErrorParaUsuario('La ruta del logo no es válida.')
  const fila: Record<string, unknown> = {
    nombre: d.nombre.trim(), nivel: d.nivel, link: link || null, texto: d.texto.trim() || null, boton: d.boton.trim().slice(0, 24) || null,
    desde: d.desde || null, hasta: d.hasta || null, orden: Number.isFinite(d.orden) ? d.orden : 0, activo: d.activo,
  }
  if (d.logo_url !== undefined) fila.logo_url = d.logo_url
  return fila
}

export async function guardarSponsor(id: number | null, d: DatosSponsor): Promise<Resultado> {
  return ejecutar('admin', async sb => {
    const fila = limpiar(d)
    if (id) sinError(await sb.from('sponsors').update(fila).eq('id', id))
    else sinError(await sb.from('sponsors').insert(fila))
    return null
  })
}

export async function cambiarActivoSponsor(id: number, activo: boolean): Promise<Resultado> {
  return ejecutar('admin', async sb => {
    sinError(await sb.from('sponsors').update({ activo }).eq('id', id))
    return null
  })
}

export async function quitarSponsor(id: number): Promise<Resultado> {
  return ejecutar('admin', async sb => {
    sinError(await sb.from('sponsors').delete().eq('id', id))
    return null
  }, { contexto: { enUso: 'Este sponsor tiene clics registrados: pausalo en vez de quitarlo.' } })
}

export async function guardarPopup(activo: boolean, frecuenciaHoras: number): Promise<Resultado> {
  return ejecutar('admin', async sb => {
    if (!Number.isFinite(frecuenciaHoras) || frecuenciaHoras < 1) throw new ErrorParaUsuario('La frecuencia tiene que ser de 1 hora o más.')
    sinError(await sb.from('config').upsert({ clave: 'sponsors_popup', valor: { activo, frecuencia_horas: Math.round(frecuenciaHoras) } }, { onConflict: 'clave' }))
    return null
  })
}
