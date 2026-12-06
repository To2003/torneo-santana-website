'use client'

import { createBrowserClient } from '@supabase/ssr'

// Cliente de navegador. Solo para el panel (subir imágenes a Storage con la
// sesión del admin) y para la página del capitán (subir comprobantes, que la
// política del bucket autoriza por token). La lectura de datos del sitio
// público va siempre por el servidor.
let cliente: ReturnType<typeof createBrowserClient> | null = null

export function createClient() {
  cliente ??= createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
  return cliente
}
