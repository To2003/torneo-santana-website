'use server'

import { redirect } from 'next/navigation'
import { createSessionClient } from '@/lib/supabase/sesion'
import { resolverAdmin } from '@/lib/admin/servidor'
import { traducirError } from '@/lib/admin/errores'

export async function iniciarSesion(_previo: { error?: string; email?: string } | undefined, form: FormData): Promise<{ error?: string; email?: string }> {
  const email = String(form.get('email') ?? '').trim()
  const password = String(form.get('password') ?? '')
  if (!email || !password) return { error: 'Completá el mail y la contraseña.', email }

  const supabase = await createSessionClient()
  const { error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) {
    if (/invalid login credentials/i.test(error.message)) return { error: 'El mail o la contraseña no coinciden.', email }
    if (/email not confirmed/i.test(error.message)) return { error: 'Ese mail todavía no está confirmado. Pedile a Toto que lo confirme.', email }
    return { error: traducirError(error), email }
  }

  // Entrar a Supabase no alcanza: tiene que estar en la tabla admins
  const admin = await resolverAdmin(supabase)
  if (!admin) {
    await supabase.auth.signOut()
    return { error: 'Tu usuario existe pero no tiene acceso al panel. Pedile a Toto que te sume.', email }
  }

  redirect(admin.rol === 'admin' ? '/admin' : '/admin/fecha')
}

export async function cerrarSesion() {
  const supabase = await createSessionClient()
  await supabase.auth.signOut()
  redirect('/admin/login')
}
