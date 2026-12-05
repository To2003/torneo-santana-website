import { createClient } from '@supabase/supabase-js'

// Segundos que Next guarda en caché cada consulta de las páginas públicas.
// El tráfico se concentra el domingo a la noche: con 60 s un resultado recién
// cargado aparece en el sitio en un minuto como mucho.
export const REVALIDATE_PUBLICO = 60

// Etiqueta de caché de todo lo que lee el sitio público. El panel la invalida
// después de cada cambio (updateTag) para que se vea al instante.
export const TAG_DATOS_PUBLICOS = 'datos-publicos'

// Cliente para leer los datos públicos desde Server Components, con la clave
// anónima. No usa cookies a propósito: leer cookies vuelve dinámica a la página
// y se pierde la caché. El cliente con sesión (@supabase/ssr) es para el panel
// /admin y se agrega en la Etapa 2.
export function createPublicClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !anonKey) {
    throw new Error('Faltan las variables NEXT_PUBLIC_SUPABASE_URL y/o NEXT_PUBLIC_SUPABASE_ANON_KEY')
  }

  return createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => fetch(input, { ...init, next: { revalidate: REVALIDATE_PUBLICO, tags: [TAG_DATOS_PUBLICOS] } }),
    },
  })
}

// Cliente anónimo SIN caché, para la página del capitán (/equipo/[token]):
// cada visita lee su cuenta al momento y nada queda guardado en la caché de Next.
export function createAnonSinCache() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !anonKey) {
    throw new Error('Faltan las variables NEXT_PUBLIC_SUPABASE_URL y/o NEXT_PUBLIC_SUPABASE_ANON_KEY')
  }
  return createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (input, init) => fetch(input, { ...init, cache: 'no-store' }) },
  })
}
