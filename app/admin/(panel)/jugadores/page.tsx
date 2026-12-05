import { exigirRol } from '@/lib/admin/servidor'
import { getPantallaPlantel } from '@/lib/admin/datos'
import { createSessionClient } from '@/lib/supabase/sesion'
import { JugadoresPantalla } from '@/components/admin/jugadores/jugadores-pantalla'

export const metadata = { title: 'Lista de buena fe · Panel' }

export default async function Pagina({ searchParams }: { searchParams: Promise<{ torneo?: string }> }) {
  await exigirRol('admin')
  const { torneo } = await searchParams
  const datos = await getPantallaPlantel(await createSessionClient(), torneo ? Number(torneo) : undefined)
  return <JugadoresPantalla key={datos.torneo?.id ?? 0} {...datos} />
}
