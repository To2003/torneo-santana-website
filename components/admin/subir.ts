'use client'

import { createClient } from '@/lib/supabase/client'
import { comprimirImagen, extensionDe, nombreDeArchivo, TIPOS_IMAGEN, validarArchivo } from '@/lib/imagenes'
import { traducirError } from '@/lib/admin/errores'

// Sube una imagen a un bucket público (escudos, productos, sponsors, instagram)
// con la sesión del admin y devuelve la RUTA con el bucket adelante
// ("escudos/furiosos-1712345678.jpg"), que es lo que se guarda en la base.
// Nunca se guarda la URL completa: el sitio la arma con publicUrl().
export async function subirImagenPublica(
  bucket: 'escudos' | 'productos' | 'sponsors' | 'instagram',
  archivo: File,
  nombreBase: string,
  ladoMaximo: number
): Promise<{ ok: true; path: string } | { ok: false; error: string }> {
  const invalido = validarArchivo(archivo, TIPOS_IMAGEN)
  if (invalido) return { ok: false, error: invalido }

  const blob = await comprimirImagen(archivo, ladoMaximo)
  const tipo = blob.type || archivo.type
  const nombre = nombreDeArchivo(nombreBase, extensionDe(tipo))

  const { error } = await createClient().storage.from(bucket).upload(nombre, blob, {
    contentType: tipo,
    cacheControl: '31536000',
    upsert: false,
  })
  if (error) return { ok: false, error: traducirError(error) }
  return { ok: true, path: `${bucket}/${nombre}` }
}
