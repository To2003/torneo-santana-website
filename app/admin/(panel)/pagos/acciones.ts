'use server'

import { randomBytes } from 'node:crypto'
import { ejecutar, ErrorParaUsuario, sinError, type Resultado } from '@/lib/admin/servidor'
import { BUCKET_COMPROBANTES, CLAVE_DATOS_PAGO, METODOS, rutaDentroDelBucket, type DatosPago } from '@/lib/plata/esquema'

// Todo lo de plata es solo para el rol "admin". Las cuentas las hacen las
// funciones de la base (aprobar_comprobante, registrar_pago_equipo,
// generar_cargos): el panel no reparte pagos en JavaScript.

const fechaValida = (f: string) => /^\d{4}-\d{2}-\d{2}$/.test(f)
const montoValido = (m: number) => Number.isFinite(m) && m > 0

// --- Comprobantes ------------------------------------------------------------------

// URL firmada de 60 s para ver un comprobante (el bucket es privado)
export async function verArchivo(path: string): Promise<Resultado<string>> {
  return ejecutar('admin', async sb => {
    const { data, error } = await sb.storage.from(BUCKET_COMPROBANTES).createSignedUrl(rutaDentroDelBucket(path), 60)
    if (error || !data) throw error ?? new ErrorParaUsuario('No se encontró el archivo.')
    return data.signedUrl
  }, { refrescar: false })
}

export async function aprobarComprobante(id: number, cargoIds: number[] | null): Promise<Resultado> {
  return ejecutar('admin', async sb => {
    sinError(await sb.rpc('aprobar_comprobante', { p_id: id, p_cargo_ids: cargoIds && cargoIds.length ? cargoIds : null }))
    return null
  })
}

export async function rechazarComprobante(id: number, motivo: string): Promise<Resultado> {
  return ejecutar('admin', async sb => {
    if (!motivo.trim()) throw new ErrorParaUsuario('Escribí el motivo: el capitán lo ve en su página.')
    sinError(await sb.rpc('rechazar_comprobante', { p_id: id, p_motivo: motivo.trim() }))
    return null
  })
}

// --- Pagos y cargos ---------------------------------------------------------------

export async function registrarPago(d: { equipoId: number; monto: number; metodo: string; fecha: string; nota: string; cargoIds: number[] | null }): Promise<Resultado> {
  return ejecutar('admin', async sb => {
    if (!montoValido(d.monto)) throw new ErrorParaUsuario('El monto tiene que ser mayor a cero.')
    if (!METODOS.some(m => m.valor === d.metodo)) throw new ErrorParaUsuario('Elegí el método de pago.')
    if (!fechaValida(d.fecha)) throw new ErrorParaUsuario('Poné la fecha del pago.')
    sinError(await sb.rpc('registrar_pago_equipo', {
      p_equipo: d.equipoId, p_monto: d.monto, p_metodo: d.metodo, p_fecha: d.fecha,
      p_nota: d.nota.trim() || null, p_cargo_ids: d.cargoIds && d.cargoIds.length ? d.cargoIds : null,
    }))
    return null
  })
}

// Un cargo por equipo inscripto en el torneo. La base no duplica si se repite.
// El monto lo pone el admin: no hay valor por defecto inventado.
export async function generarCargos(d: { torneoId: number; conceptoId: number; periodo: string; monto: number; vence: string | null }): Promise<Resultado> {
  return ejecutar('admin', async sb => {
    if (!d.periodo.trim()) throw new ErrorParaUsuario('Poné el período, por ejemplo "Fecha 9".')
    if (!montoValido(d.monto)) throw new ErrorParaUsuario('Poné el monto de la cuota.')
    if (d.vence && !fechaValida(d.vence)) throw new ErrorParaUsuario('La fecha de vencimiento no es válida.')
    sinError(await sb.rpc('generar_cargos', {
      p_torneo: d.torneoId, p_concepto: d.conceptoId, p_periodo: d.periodo.trim(), p_monto: d.monto, p_vence: d.vence || null,
    }))
    return null
  })
}

export async function guardarConcepto(d: { id?: number; nombre: string; montoSugerido: number | null; activo: boolean }): Promise<Resultado> {
  return ejecutar('admin', async sb => {
    if (!d.nombre.trim()) throw new ErrorParaUsuario('Falta el nombre del concepto.')
    const fila = { nombre: d.nombre.trim(), monto_sugerido: d.montoSugerido, activo: d.activo }
    if (d.id) sinError(await sb.from('conceptos').update(fila).eq('id', d.id))
    else sinError(await sb.from('conceptos').insert(fila))
    return null
  }, { contexto: { duplicado: 'Ya hay un concepto con ese nombre.' } })
}

// --- Links por equipo ----------------------------------------------------------------

function tokenNuevo(): string {
  // 32 caracteres seguros para URL (192 bits de azar)
  return randomBytes(24).toString('base64url')
}

export async function crearOLRegenerarLink(equipoId: number, regenerar: boolean): Promise<Resultado<string>> {
  return ejecutar('admin', async sb => {
    const token = tokenNuevo()
    if (regenerar) sinError(await sb.from('equipo_tokens').update({ token }).eq('equipo_id', equipoId))
    else sinError(await sb.from('equipo_tokens').insert({ equipo_id: equipoId, token }))
    return token
  }, { refrescar: false })
}

// --- Datos de pago -------------------------------------------------------------------

export async function guardarDatosPago(datos: DatosPago, anteriores: Record<string, unknown>): Promise<Resultado> {
  return ejecutar('admin', async sb => {
    const limpio = Object.fromEntries(Object.entries(datos).map(([k, v]) => [k, typeof v === 'string' ? v.trim() : v]))
    if (limpio.cbu && !/^\d{22}$/.test(String(limpio.cbu).replace(/\s/g, ''))) throw new ErrorParaUsuario('El CBU tiene 22 números.')
    // Se conservan las claves que ya hubiera y el panel no conoce
    const valor = { ...anteriores, ...limpio }
    sinError(await sb.from('config_privada').upsert({ clave: CLAVE_DATOS_PAGO, valor }, { onConflict: 'clave' }))
    return null
  }, { refrescar: false })
}

// --- Gastos ---------------------------------------------------------------------------

export async function crearGasto(d: { torneoId: number | null; fecha: string; categoria: string; descripcion: string; monto: number; comprobante: string | null }): Promise<Resultado> {
  return ejecutar('admin', async sb => {
    if (!fechaValida(d.fecha)) throw new ErrorParaUsuario('Poné la fecha del gasto.')
    if (!montoValido(d.monto)) throw new ErrorParaUsuario('Poné un monto mayor a cero.')
    sinError(await sb.from('gastos').insert({
      torneo_id: d.torneoId, fecha: d.fecha, categoria: d.categoria.trim() || null,
      descripcion: d.descripcion.trim() || null, monto: d.monto, comprobante_url: d.comprobante,
    }))
    return null
  }, { refrescar: false })
}

export async function quitarGasto(id: number): Promise<Resultado> {
  return ejecutar('admin', async sb => {
    sinError(await sb.from('gastos').delete().eq('id', id))
    return null
  }, { refrescar: false })
}

// --- Inventario -------------------------------------------------------------------------

export async function guardarItem(d: { id?: number; item: string; cantidad: number | null; estado: string; nota: string }): Promise<Resultado> {
  return ejecutar('admin', async sb => {
    if (!d.item.trim()) throw new ErrorParaUsuario('Falta el nombre del ítem.')
    const fila = { item: d.item.trim(), cantidad: d.cantidad, estado: d.estado.trim() || null, nota: d.nota.trim() || null }
    if (d.id) sinError(await sb.from('inventario').update(fila).eq('id', d.id))
    else sinError(await sb.from('inventario').insert(fila))
    return null
  }, { refrescar: false })
}

export async function quitarItem(id: number): Promise<Resultado> {
  return ejecutar('admin', async sb => {
    sinError(await sb.from('inventario').delete().eq('id', id))
    return null
  }, { refrescar: false })
}
