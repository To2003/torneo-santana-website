import 'server-only'
import { cookies } from 'next/headers'
import { createServerClient } from '@supabase/ssr'

// Cliente de Supabase con la sesión del usuario que está usando el panel. Todo
// lo que escribe el panel pasa por acá: la base ve al usuario logueado y las
// políticas RLS deciden qué puede hacer. Nunca se usa la clave service_role.
//
// Lee cookies, así que vuelve dinámica cualquier página que lo use: es solo para
// /admin (que nunca cachea), jamás para el sitio público.
export async function createSessionClient() {
  const cookieStore = await cookies()

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options))
          } catch {
            // Llamado desde un Server Component: no se pueden escribir cookies.
            // No pasa nada: proxy.ts ya refresca la sesión en cada request.
          }
        },
      },
    }
  )
}
