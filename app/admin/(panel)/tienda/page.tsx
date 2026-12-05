import { exigirRol } from '@/lib/admin/servidor'
import { getPantallaTienda } from '@/lib/admin/datos'
import { createSessionClient } from '@/lib/supabase/sesion'
import { TiendaPantalla } from '@/components/admin/tienda/tienda-pantalla'

export const metadata = { title: 'Tienda e Instagram · Panel' }

export default async function Pagina() {
  await exigirRol('admin')
  return <TiendaPantalla {...await getPantallaTienda(await createSessionClient())} />
}
