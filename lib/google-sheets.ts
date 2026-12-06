import Papa from 'papaparse'
import type { InstagramPost, Producto } from './types'

// Lo único que todavía se lee del Google Sheets: Instagram y la tienda.
// Es una excepción deliberada de la Etapa 1: se pasan a la base cuando el panel
// pueda subir imágenes. Mientras config.fuente_instagram / config.fuente_tienda
// valgan "sheet", lib/datos.ts usa estas funciones.
// El resto de las lecturas del Sheet se borró al cerrar la Etapa 1: el Sheet
// queda intacto como respaldo, pero el sitio ya no lo lee.

const SHEET_ID = process.env.GOOGLE_SHEETS_ID || '1uSkYMWMITS2kaRx_XRe4XgMx6HXb0YieFaFXgQH3iu8'
const CACHE_REVALIDATE = 60

// Función para leer la hoja pública en formato CSV
async function getSheetData(sheetName: string): Promise<string[][] | null> {
  try {
    // headers=1 fuerza a Google a tratar solo la fila 1 como encabezado. Sin
    // esto, si una columna viene vacía en las primeras filas de datos (ej.
    // "Numero" sin completar), Google intenta "adivinar" cuántas filas son
    // encabezado y puede tragarse esas filas enteras, fusionándolas con el
    // título en vez de devolverlas como datos
    const url = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(sheetName)}&headers=1`

    const res = await fetch(url, { next: { revalidate: CACHE_REVALIDATE } })
    const text = await res.text()

    // Si el spreadsheet entero no es accesible, Google devuelve HTML en vez de CSV.
    // OJO: si el nombre de la PESTAÑA no existe, Google NO tira error acá -
    // devuelve silenciosamente el contenido de la primera pestaña del archivo
    // (por eso mapearColumnasPartidos valida que el formato sea el esperado)
    if (text.includes('<html')) return null

    // Parseamos el CSV
    const result = Papa.parse(text, { header: false })
    return result.data as string[][]
  } catch (error) {
    console.error(`[v0] Error fetching Google Sheets (${sheetName}):`, error)
    return null
  }
}

// Quita caracteres invisibles que suelen colarse al pegar texto en Sheets
// (word joiner, zero-width space, BOM, etc.) y espacios de sobra
function limpiarTexto(valor: string): string {
  return valor.replace(/[​-‍﻿⁠]/g, '').trim()
}

// Normaliza un nombre de equipo para comparar sin importar mayúsculas,
// acentos o espacios (ej: "SUPER AMIGOS" y "Superamigos" deben matchear)
function normalizarNombre(valor: string): string {
  return limpiarTexto(valor)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
}

// Convierte un link para compartir de Google Drive (el que se copia con
// "Compartir -> Cualquier usuario con el enlace") en una URL de imagen
// directa que sirve para un <img src>. Si no reconoce el formato, devuelve
// el link tal cual (por si ya es una URL de imagen de otro lado).
function normalizarUrlImagen(valor: string, ancho = 800): string {
  const url = limpiarTexto(valor || '')
  if (!url) return ''

  const patronesDrive = [
    /\/file\/d\/([a-zA-Z0-9_-]+)/, // drive.google.com/file/d/ID/view
    /\/d\/([a-zA-Z0-9_-]+)/,       // drive.google.com/d/ID
    /[?&]id=([a-zA-Z0-9_-]+)/,     // drive.google.com/open?id=ID o uc?id=ID
  ]

  for (const patron of patronesDrive) {
    const match = url.match(patron)
    if (match) return `https://drive.google.com/thumbnail?id=${match[1]}&sz=w${ancho}`
  }

  return url
}

// --- Lectura de columnas por nombre de encabezado ---------------------------
// En vez de leer cada hoja por posición fija (row[4], row[5]...), buscamos la
// columna por el TEXTO de su encabezado. Así, si alguien agrega, saca o
// reordena una columna en el Sheet, el sitio la sigue encontrando sola en vez
// de leer el dato de al lado y romperse en silencio (nos pasó varias veces).

// Busca el índice de una columna por su encabezado (tolerante a mayúsculas,
// acentos y espacios). Devuelve -1 si no la encuentra.
function indiceColumna(encabezados: string[], nombreColumna: string): number {
  const objetivo = normalizarNombre(nombreColumna)
  return encabezados.findIndex(h => normalizarNombre(h || '') === objetivo)
}

// Arma un "lector" para una fila: col(row, 'Nombre de Columna') devuelve el
// valor de esa columna en esa fila, buscándola por el encabezado.
function lectorDeFilas(encabezados: string[]) {
  return (row: string[], nombreColumna: string): string => {
    const idx = indiceColumna(encabezados, nombreColumna)
    return idx >= 0 ? (row[idx] || '') : ''
  }
}

// Lee la hoja "Instagram" para el carrusel de posteos de la home.
// Columnas: Imagen (link de Drive) | Link al posteo/perfil | Texto (opcional)
export async function getInstagramPosts(): Promise<InstagramPost[]> {
  const data = await getSheetData('Instagram')
  if (!data) return []

  // La hoja tiene un título arriba, así que buscamos la fila que tenga el
  // encabezado "IMAGENES" en vez de asumir que los datos arrancan en la fila 2
  const indiceEncabezado = data.findIndex(row => indiceColumna(row, 'IMAGENES') >= 0)
  if (indiceEncabezado < 0) return []

  const encabezados = data[indiceEncabezado]
  const col = lectorDeFilas(encabezados)
  const rows = data.slice(indiceEncabezado + 1)

  return rows
    .filter(row => col(row, 'IMAGENES').trim() !== '')
    .map((row, index) => ({
      id: String(index + 1),
      imagen: normalizarUrlImagen(col(row, 'IMAGENES')),
      link: col(row, 'LINK').trim() !== '' ? limpiarTexto(col(row, 'LINK')) : 'https://instagram.com',
      texto: col(row, 'TEXTO').trim() !== '' ? limpiarTexto(col(row, 'TEXTO')) : undefined,
    }))
}

// Convierte "$55.000" -> 55000
function parsePrecio(valor: string): number {
  const limpio = (valor || '').replace(/[^\d]/g, '')
  const n = parseInt(limpio, 10)
  return Number.isFinite(n) ? n : 0
}

// Convierte "S, M, L Y XLL" -> ["S","M","L","XLL"]. "-" o vacío -> []
function parseOpciones(valor: string): string[] {
  const limpio = limpiarTexto(valor || '')
  if (!limpio || limpio === '-') return []

  return limpio
    .split(/,|\s+y\s+/i)
    .map(v => v.trim())
    .filter(v => v !== '' && v !== '-')
}

// Lee la hoja "Tienda". Columnas: Nombre Producto | Tipo Producto | Precio
// | Descripcion Producto | Imagen | Talles | Colores
export async function getProductos(): Promise<Producto[]> {
  const data = await getSheetData('Tienda')
  if (!data || data.length < 2) return []

  const encabezados = data[0]
  const col = lectorDeFilas(encabezados)

  return data.slice(1)
    .filter(row => col(row, 'Nombre Producto').trim() !== '')
    .map((row, index) => ({
      id: String(index + 1),
      nombre: limpiarTexto(col(row, 'Nombre Producto')),
      tipo: limpiarTexto(col(row, 'Tipo Producto')),
      precio: parsePrecio(col(row, 'Precio')),
      descripcion: limpiarTexto(col(row, 'Descripcion Producto')),
      imagen: col(row, 'Imagen').trim() !== '' ? normalizarUrlImagen(col(row, 'Imagen')) : undefined,
      talles: parseOpciones(col(row, 'Talles')),
      colores: parseOpciones(col(row, 'Colores'))
    }))
}
