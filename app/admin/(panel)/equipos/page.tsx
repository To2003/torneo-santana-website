import { exigirRol } from '@/lib/admin/servidor'
import { getPantallaPlantel } from '@/lib/admin/datos'
import { createSessionClient } from '@/lib/supabase/sesion'
import { EquiposPantalla } from '@/components/admin/equipos/equipos-pantalla'

export const metadata = { title: 'Equipos · Panel' }

export default async function Pagina({ searchParams }: { searchParams: Promise<{ torneo?: string }> }) {
  await exigirRol('admin')
  const { torneo } = await searchParams
  const datos = await getPantallaPlantel(await createSessionClient(), torneo ? Number(torneo) : undefined)
  return <EquiposPantalla key={datos.torneo?.id ?? 0} {...datos} />
}
