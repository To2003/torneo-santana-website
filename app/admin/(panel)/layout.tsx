import { redirect } from 'next/navigation'
import { Shell } from '@/components/admin/shell'
import { getAdminActual } from '@/lib/admin/servidor'

// Todo lo de /admin salvo el login. Si el usuario no es admin, al login.
// El rol de cada pantalla lo controla la pantalla (exigirRol), en el servidor.
export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const admin = await getAdminActual()
  if (!admin) redirect('/admin/login?motivo=sin-acceso')

  return <Shell rol={admin.rol} nombre={admin.nombre}>{children}</Shell>
}
