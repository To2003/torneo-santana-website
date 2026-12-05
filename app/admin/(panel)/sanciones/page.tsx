import { exigirRol } from '@/lib/admin/servidor'
import { getPantallaSanciones } from '@/lib/admin/datos'
import { createSessionClient } from '@/lib/supabase/sesion'
import { SancionesPantalla } from '@/components/admin/sanciones/sanciones-pantalla'

export const metadata = { title: 'Sanciones · Panel' }

export default async function Pagina({ searchParams }: { searchParams: Promise<{ torneo?: string }> }) {
  await exigirRol('admin')
  const { torneo } = await searchParams
  const datos = await getPantallaSanciones(await createSessionClient(), torneo ? Number(torneo) : undefined)
  return <SancionesPantalla key={datos.torneo?.id ?? 0} {...datos} />
}
