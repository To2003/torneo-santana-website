// Las columnas de imagen (escudo_url, imagen_url, logo_url) guardan la ruta con
// el bucket adelante, por ejemplo "escudos/furiosos.jpg". Por eso se arma la URL
// concatenando y NO con supabase.storage.from(bucket).getPublicUrl(path): from()
// vuelve a agregar el bucket y la URL queda /escudos/escudos/...
export function publicUrl(path: string): string {
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${path}`
}
