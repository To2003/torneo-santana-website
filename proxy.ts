import { NextResponse, type NextRequest } from 'next/server'
import { createServerClient } from '@supabase/ssr'

// proxy.ts es el nombre que Next 16 le da a middleware.ts.
//
// - /admin/*: refresca la sesión de Supabase y, si no hay usuario, manda al
//   login. Esto es comodidad de navegación, no seguridad: lo que protege los
//   datos son las políticas RLS de la base. El rol (admin o resultados) se
//   controla en el servidor de cada pantalla.
// - /admin y /equipo/*: nunca indexables y sin Referer (el link del capitán
//   lleva un token que no tiene que filtrarse a otros sitios).
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  let response = NextResponse.next({ request })

  if (pathname.startsWith('/admin')) {
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return request.cookies.getAll()
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
            response = NextResponse.next({ request })
            cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options))
          },
        },
      }
    )

    // getUser valida el token contra Supabase (y lo renueva si hace falta)
    const { data: { user } } = await supabase.auth.getUser()

    // El login, y la vista previa local (que da 404 si no está habilitada)
    const libre = pathname === '/admin/login' || pathname.startsWith('/admin/vista-previa/')
    if (!user && !libre) {
      const url = request.nextUrl.clone()
      url.pathname = '/admin/login'
      url.search = ''
      return conCabecerasPrivadas(NextResponse.redirect(url))
    }
  }

  return conCabecerasPrivadas(response)
}

function conCabecerasPrivadas(response: NextResponse) {
  response.headers.set('X-Robots-Tag', 'noindex, nofollow')
  response.headers.set('Referrer-Policy', 'no-referrer')
  return response
}

export const config = {
  matcher: ['/admin/:path*', '/equipo/:path*'],
}
