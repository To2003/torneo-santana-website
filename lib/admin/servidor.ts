import 'server-only'
import { cache } from 'react'
import { redirect } from 'next/navigation'
import { refresh, revalidatePath, updateTag } from 'next/cache'
import type { SupabaseClient } from '@supabase/supabase-js'
import { createSessionClient } from '@/lib/supabase/sesion'
import { TAG_DATOS_PUBLICOS } from '@/lib/supabase/server'
import { traducirError, type ContextoError } from './errores'

// Roles del panel (tabla admins.rol)
//  - admin: ve todo
//  - resultados: solo la carga de fecha. No ve plata ni sponsors.
export type Rol = 'admin' | 'resultados'

export interface AdminActual {
  userId: string
  email: string
  nombre: string
  rol: Rol
}

// Quién está usando el panel. null si no hay sesión o si el usuario no está en
// la tabla admins. Se calcula una vez por request.
export const getAdminActual = cache(async (): Promise<AdminActual | null> => {
  return resolverAdmin(await createSessionClient())
})

// Resuelve el admin con un cliente ya creado (el login lo usa con el mismo
// cliente que acaba de entrar, para no depender de que las cookies nuevas ya
// estén visibles).
export async function resolverAdmin(supabase: SupabaseClient): Promise<AdminActual | null> {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  // La fila propia de admins dice el rol. Si RLS no deja leerla, se usa
  // es_admin() (la función que usan las políticas) como respaldo.
  const { data: fila } = await supabase
    .from('admins')
    .select('nombre, rol')
    .eq('user_id', user.id)
    .maybeSingle()

  if (fila) {
    return {
      userId: user.id,
      email: user.email ?? '',
      nombre: fila.nombre || user.email || 'Admin',
      rol: fila.rol === 'resultados' ? 'resultados' : 'admin',
    }
  }

  const { data: esAdmin } = await supabase.rpc('es_admin')
  if (esAdmin === true) {
    return { userId: user.id, email: user.email ?? '', nombre: user.email ?? 'Admin', rol: 'admin' }
  }
  return null
}

// Para las páginas del panel: si no hay admin, al login; si el rol no alcanza,
// a la carga de fecha (lo único que ve el rol "resultados"). Se controla en el
// servidor, no solo escondiendo el menú.
export async function exigirRol(rol: Rol = 'admin'): Promise<AdminActual> {
  const admin = await getAdminActual()
  if (!admin) redirect('/admin/login?motivo=sin-acceso')
  if (rol === 'admin' && admin.rol !== 'admin') redirect('/admin/fecha')
  return admin
}

// --- Acciones (escrituras) -----------------------------------------------------

export type Resultado<T = null> = { ok: true; data: T } | { ok: false; error: string }

// El sitio público lee con caché (60 s). Después de cada cambio del panel se
// invalida para que el admin vea lo que cargó al instante, sin esperar.
export function refrescarSitio() {
  updateTag(TAG_DATOS_PUBLICOS)
  revalidatePath('/', 'layout')
}

// Envoltorio de todas las acciones del panel:
//  1. exige sesión y rol (defensa extra; la seguridad real es RLS),
//  2. corre la escritura con la sesión del usuario,
//  3. traduce cualquier error a castellano,
//  4. invalida la caché del sitio si salió bien, o al menos refresca la
//     pantalla del panel: la respuesta de la acción ya trae los datos nuevos y
//     el botón sigue "trabajando" hasta que están pintados (ver useAccion).
export async function ejecutar<T>(
  rol: Rol,
  fn: (supabase: SupabaseClient, admin: AdminActual) => Promise<T>,
  // lectura: la acción solo lee (una URL firmada, lo que se pierde al borrar): no refresca nada
  opciones: { contexto?: ContextoError; refrescar?: boolean; lectura?: boolean } = {}
): Promise<Resultado<T>> {
  const admin = await getAdminActual()
  if (!admin) return { ok: false, error: 'Tu sesión venció. Volvé a entrar al panel.' }
  if (rol === 'admin' && admin.rol !== 'admin') return { ok: false, error: 'No tenés permiso para hacer esto.' }

  try {
    const supabase = await createSessionClient()
    const data = await fn(supabase, admin)
    if (opciones.lectura) { /* nada que refrescar */ }
    else if (opciones.refrescar !== false) refrescarSitio()
    else refresh()
    return { ok: true, data }
  } catch (error) {
    if (error instanceof ErrorParaUsuario) return { ok: false, error: error.message }
    console.error('[panel]', error)
    return { ok: false, error: traducirError(error, opciones.contexto) }
  }
}

// Un error que ya está escrito para el usuario (validaciones propias del panel)
export class ErrorParaUsuario extends Error {}

// Lanza el error de Supabase si lo hay, para que ejecutar() lo traduzca
export function sinError<T>(res: { data: T; error: unknown }): T {
  if (res.error) throw res.error
  return res.data
}
