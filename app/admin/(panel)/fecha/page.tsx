import { exigirRol } from '@/lib/admin/servidor'
import { getCargaFecha } from '@/lib/admin/datos'
import { createSessionClient } from '@/lib/supabase/sesion'
import { CargaFechaPantalla } from '@/components/admin/fecha/carga-fecha'

export const metadata = { title: 'Carga de fecha · Panel' }

export default async function CargaFechaPage({ searchParams }: { searchParams: Promise<{ torneo?: string; fecha?: string }> }) {
  await exigirRol('resultados')
  const { torneo, fecha } = await searchParams
  const datos = await getCargaFecha(
    await createSessionClient(),
    torneo ? Number(torneo) : undefined,
    fecha ? Number(fecha) : undefined
  )
  return <CargaFechaPantalla {...datos} />
}
