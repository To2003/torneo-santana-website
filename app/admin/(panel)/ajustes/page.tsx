import { exigirRol } from '@/lib/admin/servidor'
import { getPantallaAjustes } from '@/lib/admin/datos'
import { createSessionClient } from '@/lib/supabase/sesion'
import { AjustesPantalla } from '@/components/admin/ajustes/ajustes-pantalla'

export const metadata = { title: 'Ajustes · Panel' }

export default async function Pagina() {
  await exigirRol('admin')
  return <AjustesPantalla {...await getPantallaAjustes(await createSessionClient())} />
}
