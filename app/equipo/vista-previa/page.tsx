import { notFound } from 'next/navigation'
import { CuentaEquipo } from '@/components/capitan/cuenta-equipo'

// VISTA PREVIA LOCAL de la página del capitán con datos de EJEMPLO (no lee ni
// escribe la base). Solo existe con ADMIN_VISTA_PREVIA=1; en Vercel da 404.
// El botón de subir comprobante fallaría al registrar: el token es inventado.
export const dynamic = 'force-dynamic'

export default function VistaPreviaCapitan({ searchParams: _ }: { searchParams: Promise<Record<string, string>> }) {
  if (process.env.ADMIN_VISTA_PREVIA !== '1') notFound()
  return (
    <CuentaEquipo
      token="token-de-ejemplo"
      escudo={{ color: '#8E4B9E', logo: null }}
      cuenta={{
        equipo: 'Equipo de ejemplo', torneo: 'Ejemplo · datos inventados', saldo: 50000, pagado: 75000,
        cargos: [
          { id: 1, detalle: 'Cuota · Fecha 7', vence: '2026-11-16', monto: 25000, pendiente: 0 },
          { id: 2, detalle: 'Cuota · Fecha 8', vence: '2026-11-23', monto: 25000, pendiente: 0 },
          { id: 3, detalle: 'Cuota · Fecha 9', vence: '2026-11-30', monto: 25000, pendiente: 25000 },
          { id: 4, detalle: 'Cuota · Fecha 10', vence: '2026-12-07', monto: 25000, pendiente: 25000 },
        ],
      }}
      comprobantes={[
        { id: 1, fecha: '2026-11-18', monto: 50000, metodo: 'Transferencia', estado: 'aprobado' },
        { id: 2, fecha: '2026-11-25', monto: 25000, metodo: 'Transferencia', estado: 'rechazado', motivo: 'No se lee el monto' },
        { id: 3, fecha: '2026-12-01', monto: 25000, metodo: 'Efectivo', estado: 'pendiente' },
      ]}
      datosPago={{ alias: 'ejemplo.alias', titular: 'Organización (ejemplo)', efectivo_donde: 'Maestro Santana 335, Tigre', efectivo_cuando: 'Domingos desde las 13:30' }}
    />
  )
}
