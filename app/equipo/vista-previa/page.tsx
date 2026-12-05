import { notFound } from 'next/navigation'
import { CuentaEquipo } from '@/components/capitan/cuenta-equipo'
import { armarCuenta, normalizarCargos, normalizarComprobantes, normalizarDatosPago, normalizarPagos } from '@/lib/plata/esquema'

// VISTA PREVIA LOCAL de la página del capitán con datos de EJEMPLO (no lee ni
// escribe la base). Solo existe con ADMIN_VISTA_PREVIA=1; en Vercel da 404.
// El botón de subir comprobante fallaría al registrar: el token es inventado.
export const dynamic = 'force-dynamic'

export default async function VistaPreviaCapitan({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  if (process.env.ADMIN_VISTA_PREVIA !== '1') notFound()
  // ?paso=aprobado: el mismo equipo después de que la organización aprobó el
  // comprobante de la fecha 10 (para el video tutorial)
  const aprobado = (await searchParams).paso === 'aprobado'
  // Filas de EJEMPLO con la forma exacta de cargos_por_token, pagos_por_token,
  // comprobantes_por_token y datos_pago_por_token, pasadas por los mismos
  // normalizadores que la página real
  const cargos = normalizarCargos([
    { cargo_id: 1, torneo: 'Torneo de ejemplo', concepto: 'Cuota', periodo: 'Fecha 7', monto: '25000.00', vence_el: '2026-11-16', pagado: '25000.00', saldo: '0.00' },
    { cargo_id: 2, torneo: 'Torneo de ejemplo', concepto: 'Cuota', periodo: 'Fecha 8', monto: '25000.00', vence_el: '2026-11-23', pagado: '25000.00', saldo: '0.00' },
    { cargo_id: 3, torneo: 'Torneo de ejemplo', concepto: 'Cuota', periodo: 'Fecha 9', monto: '25000.00', vence_el: '2026-11-30', pagado: '10000.00', saldo: '15000.00' },
    aprobado
      ? { cargo_id: 4, torneo: 'Torneo de ejemplo', concepto: 'Cuota', periodo: 'Fecha 10', monto: '25000.00', vence_el: '2026-12-07', pagado: '25000.00', saldo: '0.00' }
      : { cargo_id: 4, torneo: 'Torneo de ejemplo', concepto: 'Cuota', periodo: 'Fecha 10', monto: '25000.00', vence_el: '2026-12-07', pagado: '0', saldo: '25000.00' },
  ])
  const pagos = normalizarPagos([
    { fecha: '2026-11-18', metodo: 'transferencia', monto: '50000.00', periodo: 'Fecha 7' },
    { fecha: '2026-11-29', metodo: 'efectivo', monto: '10000.00', periodo: 'Fecha 9' },
    ...(aprobado ? [{ fecha: '2026-12-05', metodo: 'transferencia', monto: '25000.00', periodo: 'Fecha 10' }] : []),
  ])
  return (
    <CuentaEquipo
      token="token-de-ejemplo"
      escudo={{ color: '#8E4B9E', logo: null }}
      cuenta={armarCuenta(cargos, pagos, 'Equipo de ejemplo', 'Ejemplo · datos inventados')}
      vistaPrevia
      comprobantes={normalizarComprobantes([
        ...(aprobado ? [{ id: 4, monto: '25000.00', metodo: 'transferencia', fecha_pago: '2026-12-05', estado: 'aprobado', motivo_rechazo: null, creado_en: '2026-12-05T21:00:00Z' }] : []),
        { id: 3, monto: '25000.00', metodo: 'efectivo', fecha_pago: '2026-12-01', estado: 'pendiente', motivo_rechazo: null, creado_en: '2026-12-01T21:00:00Z' },
        { id: 2, monto: '25000.00', metodo: 'transferencia', fecha_pago: '2026-11-25', estado: 'rechazado', motivo_rechazo: 'No se lee el monto', creado_en: '2026-11-25T21:00:00Z' },
        { id: 1, monto: '50000.00', metodo: 'transferencia', fecha_pago: '2026-11-18', estado: 'aprobado', motivo_rechazo: null, creado_en: '2026-11-18T21:00:00Z' },
      ])}
      datosPago={normalizarDatosPago({ alias: 'ejemplo.alias', cbu: '', titular: 'Organización (ejemplo)', efectivo_donde: 'Maestro Santana 335, Tigre', efectivo_cuando: 'Domingos desde las 13:30', mercado_pago_link: '', whatsapp: '' })}
    />
  )
}
