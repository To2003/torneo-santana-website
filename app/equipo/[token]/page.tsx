import { notFound } from 'next/navigation'
import { createAnonSinCache } from '@/lib/supabase/server'
import { publicUrl } from '@/lib/supabase/storage'
import { normalizarComprobantes, normalizarCuenta, normalizarDatosPago } from '@/lib/plata/esquema'
import { CuentaEquipo } from '@/components/capitan/cuenta-equipo'
import { tokenConFormatoValido } from '@/lib/plata/token'

// Nunca se cachea: cada visita lee la cuenta al momento
export const dynamic = 'force-dynamic'

export default async function CuentaEquipoPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  // Token con forma inválida o que no existe: el mismo 404 genérico, sin pistas
  if (!tokenConFormatoValido(token)) notFound()

  const sb = createAnonSinCache()
  const { data: valido, error: errorToken } = await sb.rpc('token_valido', { p_token: token })
  if (errorToken) throw new Error('No se pudo verificar el link')
  if (valido !== true) notFound()

  const [cuentaRes, comprobantesRes, datosRes] = await Promise.all([
    sb.rpc('cuenta_por_token', { p_token: token }),
    sb.rpc('comprobantes_por_token', { p_token: token }),
    sb.rpc('datos_pago_por_token', { p_token: token }),
  ])
  if (cuentaRes.error || comprobantesRes.error || datosRes.error) {
    console.error('[capitán] no se pudo leer la cuenta:', cuentaRes.error?.message, comprobantesRes.error?.message, datosRes.error?.message)
    throw new Error('No se pudo leer la cuenta del equipo')
  }

  const cuenta = normalizarCuenta(cuentaRes.data)

  // Escudo y color del equipo (tabla pública)
  let escudo: { color: string | null; logo: string | null } = { color: null, logo: null }
  if (cuenta.equipoId !== undefined) {
    const { data } = await sb.from('equipos').select('color, escudo_url').eq('id', cuenta.equipoId).maybeSingle()
    if (data) escudo = { color: data.color, logo: data.escudo_url ? publicUrl(data.escudo_url) : null }
  }

  return (
    <CuentaEquipo
      token={token}
      cuenta={cuenta}
      comprobantes={normalizarComprobantes(comprobantesRes.data)}
      datosPago={normalizarDatosPago(datosRes.data)}
      escudo={escudo}
    />
  )
}
