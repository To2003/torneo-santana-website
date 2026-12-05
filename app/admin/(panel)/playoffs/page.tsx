import { exigirRol } from '@/lib/admin/servidor'
import { getPantallaPlayoffs } from '@/lib/admin/datos'
import { createSessionClient } from '@/lib/supabase/sesion'
import { PlayoffsPantalla } from '@/components/admin/playoffs/playoffs-pantalla'

export const metadata = { title: 'Playoffs · Panel' }

export default async function Pagina() {
  await exigirRol('admin')
  return <PlayoffsPantalla {...await getPantallaPlayoffs(await createSessionClient())} />
}
