import { notFound } from 'next/navigation'
import { Shell } from '@/components/admin/shell'
import { createPublicClient } from '@/lib/supabase/server'
import { getCargaFecha, getPantallaTorneos } from '@/lib/admin/datos'
import { CargaFechaPantalla } from '@/components/admin/fecha/carga-fecha'
import { TorneosPantalla } from '@/components/admin/torneos/torneos-pantalla'

// VISTA PREVIA LOCAL del panel, para revisar pantallas sin una sesión de admin.
// - Solo existe si el servidor corre con ADMIN_VISTA_PREVIA=1 (en Vercel no
//   está definida: la ruta da 404).
// - Lee con la clave anónima (solo tablas públicas) y las pantallas reciben
//   soloLectura: no guardan nada.
export default async function VistaPrevia({ params, searchParams }: {
  params: Promise<{ pantalla: string }>
  searchParams: Promise<{ torneo?: string; fecha?: string }>
}) {
  if (process.env.ADMIN_VISTA_PREVIA !== '1') notFound()
  const { pantalla } = await params
  const sp = await searchParams
  const sb = createPublicClient()

  let contenido: React.ReactNode
  if (pantalla === 'fecha') {
    const datos = await getCargaFecha(sb, sp.torneo ? Number(sp.torneo) : undefined, sp.fecha ? Number(sp.fecha) : undefined)
    contenido = <CargaFechaPantalla {...datos} soloLectura rutaBase="/admin/vista-previa/fecha" />
  } else if (pantalla === 'torneos') {
    contenido = <TorneosPantalla {...await getPantallaTorneos(sb)} soloLectura />
  } else {
    notFound()
  }

  return <Shell rol="admin" nombre="Vista previa">{contenido}</Shell>
}
