import { exigirRol } from '@/lib/admin/servidor'
import { getPantallaTorneos } from '@/lib/admin/datos'
import { createSessionClient } from '@/lib/supabase/sesion'
import { TorneosPantalla } from '@/components/admin/torneos/torneos-pantalla'

export const metadata = { title: 'Torneos · Panel' }

export default async function TorneosPage() {
  await exigirRol('admin')
  const datos = await getPantallaTorneos(await createSessionClient())
  return <TorneosPantalla {...datos} />
}
