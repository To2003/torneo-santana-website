import { notFound } from 'next/navigation'
import { createAnonSinCache } from '@/lib/supabase/server'
import { publicUrl } from '@/lib/supabase/storage'
import { armarCuenta, normalizarCargos, normalizarComprobantes, normalizarDatosPago, normalizarPagos } from '@/lib/plata/esquema'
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

  // Las funciones del link del capitán (12-etapa2.sql), con sus formas exactas.
  // cuenta_por_token (de un SQL anterior: equipo, torneo, cargado, pagado,
  // saldo) se usa solo para el nombre del equipo: ninguna de las otras lo trae.
  const [cargosRes, pagosRes, comprobantesRes, datosRes, nombreRes] = await Promise.all([
    sb.rpc('cargos_por_token', { p_token: token }),
    sb.rpc('pagos_por_token', { p_token: token }),
    sb.rpc('comprobantes_por_token', { p_token: token }),
    sb.rpc('datos_pago_por_token', { p_token: token }),
    sb.rpc('cuenta_por_token', { p_token: token }),
  ])
  const error = cargosRes.error || pagosRes.error || comprobantesRes.error || datosRes.error
  if (error) {
    console.error('[capitán] no se pudo leer la cuenta:', error.message)
    throw new Error('No se pudo leer la cuenta del equipo')
  }

  const filaNombre = (Array.isArray(nombreRes.data) ? nombreRes.data[0] : null) as { equipo?: string; torneo?: string } | null
  const cargos = normalizarCargos(cargosRes.data)
  const cuenta = armarCuenta(cargos, normalizarPagos(pagosRes.data), filaNombre?.equipo ?? undefined, filaNombre?.torneo ?? cargos[0]?.torneo)

  // Escudo y color del equipo (tabla pública), por el nombre
  let escudo: { color: string | null; logo: string | null } = { color: null, logo: null }
  if (cuenta.equipo) {
    const { data } = await sb.from('equipos').select('color, escudo_url').eq('nombre', cuenta.equipo).maybeSingle()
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
