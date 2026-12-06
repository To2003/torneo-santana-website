import { exigirRol } from '@/lib/admin/servidor'
import { getPantallaPlata } from '@/lib/admin/datos'
import { createSessionClient } from '@/lib/supabase/sesion'
import { PlataPantalla } from '@/components/admin/pagos/plata-pantalla'

export const metadata = { title: 'Pagos y gastos · Panel' }

// Solo rol admin: el rol "resultados" no ve plata
export default async function PagosPage() {
  await exigirRol('admin')
  const datos = await getPantallaPlata(await createSessionClient())
  return <PlataPantalla {...datos} />
}
