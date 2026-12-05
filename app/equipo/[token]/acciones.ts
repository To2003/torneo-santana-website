'use server'

import { createAnonSinCache } from '@/lib/supabase/server'
import { traducirError } from '@/lib/admin/errores'
import { METODOS } from '@/lib/plata/esquema'
import { tokenConFormatoValido } from '@/lib/plata/token'

// El capitán no tiene sesión: su acceso es el token. Todo pasa por las
// funciones de la base (RPC), que validan el token y los límites (por ejemplo,
// 5 comprobantes pendientes como máximo).

export async function registrarComprobante(entrada: {
  token: string
  archivo: string // ruta dentro del bucket: "<token>/<uuid>.<ext>"
  monto: number
  metodo: string
  fecha: string // AAAA-MM-DD
  nota: string
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const { token, archivo, monto, metodo, fecha, nota } = entrada
  if (!tokenConFormatoValido(token) || !archivo.startsWith(`${token}/`)) return { ok: false, error: 'El link no es válido.' }
  if (!Number.isFinite(monto) || monto <= 0) return { ok: false, error: 'Poné el monto que pagaste.' }
  if (!METODOS.some(m => m.valor === metodo)) return { ok: false, error: 'Elegí cómo pagaste.' }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return { ok: false, error: 'Poné la fecha en que pagaste.' }

  const { error } = await createAnonSinCache().rpc('registrar_comprobante', {
    p_token: token,
    p_archivo: archivo,
    p_monto: monto,
    p_metodo: metodo,
    p_fecha: fecha,
    p_nota: nota.trim() || null,
  })
  // Sin el token en los logs
  if (error) {
    console.error('[capitán] registrar_comprobante falló:', error.code, error.message)
    return { ok: false, error: traducirError(error) }
  }
  return { ok: true }
}
