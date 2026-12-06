// Imágenes y archivos que se suben desde el navegador (panel y página del
// capitán). Las funciones puras están probadas en imagenes.test.ts; las que
// usan canvas solo corren en el navegador.

export const TIPOS_IMAGEN = ['image/jpeg', 'image/png', 'image/webp']
export const TIPOS_COMPROBANTE = [...TIPOS_IMAGEN, 'application/pdf']
export const MAX_BYTES = 5 * 1024 * 1024 // 5 MB

// Tamaño final manteniendo la proporción, con el lado mayor ≤ maximo
export function tamanoReducido(ancho: number, alto: number, maximo: number): { ancho: number; alto: number } {
  const mayor = Math.max(ancho, alto)
  if (mayor <= maximo) return { ancho, alto }
  const factor = maximo / mayor
  return { ancho: Math.round(ancho * factor), alto: Math.round(alto * factor) }
}

// Nombre de archivo seguro: sin espacios, acentos ni símbolos, más una marca
// de tiempo para que el navegador no muestre una versión vieja del caché.
export function nombreDeArchivo(base: string, extension: string, ahora = Date.now()): string {
  const slug = base
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40) || 'archivo'
  return `${slug}-${ahora}.${extension.replace(/^\./, '')}`
}

export function extensionDe(tipo: string): string {
  return { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'application/pdf': 'pdf' }[tipo] ?? 'bin'
}

// Validación antes de subir. Devuelve el mensaje de error o null.
export function validarArchivo(archivo: { type: string; size: number }, tiposPermitidos: string[], maxBytes = MAX_BYTES): string | null {
  if (!tiposPermitidos.includes(archivo.type)) {
    return tiposPermitidos.includes('application/pdf')
      ? 'Tiene que ser una foto (JPG, PNG o WEBP) o un PDF.'
      : 'Tiene que ser una imagen JPG, PNG o WEBP.'
  }
  if (archivo.size > maxBytes) return `Pesa demasiado: el máximo es ${Math.round(maxBytes / 1024 / 1024)} MB.`
  return null
}

// --- Solo navegador --------------------------------------------------------------

// Achica la imagen en el navegador (lado mayor ≤ maximo) y la pasa a JPEG
// (calidad ~0,8). Si algo falla (navegador viejo, formato raro), devuelve el
// archivo original para no trabar la subida.
export async function comprimirImagen(archivo: File, maximo = 1600, calidad = 0.8): Promise<Blob> {
  if (!TIPOS_IMAGEN.includes(archivo.type)) return archivo
  try {
    const bitmap = await createImageBitmap(archivo)
    const { ancho, alto } = tamanoReducido(bitmap.width, bitmap.height, maximo)
    const canvas = document.createElement('canvas')
    canvas.width = ancho
    canvas.height = alto
    const ctx = canvas.getContext('2d')
    if (!ctx) return archivo
    // Fondo blanco: un PNG con transparencia no queda negro al pasar a JPEG
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, ancho, alto)
    ctx.drawImage(bitmap, 0, 0, ancho, alto)
    bitmap.close?.()
    const blob = await new Promise<Blob | null>(res => canvas.toBlob(res, 'image/jpeg', calidad))
    // Si "comprimida" quedó más pesada (ya era chica), se sube la original
    return blob && blob.size < archivo.size ? blob : archivo
  } catch {
    return archivo
  }
}
