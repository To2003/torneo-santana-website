import { Encabezado } from '@/components/admin/shell'
import { Esqueleto } from '@/components/admin/ui'

// Esqueleto de una pantalla del panel mientras llegan los datos (loading.tsx).
// Mismo título y misma forma que la pantalla, así nada salta al cargar.
export function PantallaCargando({ titulo, tarjetas = [5, 4] }: { titulo: string; tarjetas?: number[] }) {
  return (
    <>
      <Encabezado titulo={titulo}><span className="skel" style={{ width: 160, height: 34 }} aria-hidden="true" /></Encabezado>
      <div className="wrap" aria-busy="true">
        <span className="sr-only" role="status">Cargando {titulo.toLowerCase()}…</span>
        {tarjetas.map((lineas, i) => (
          <section key={i} className="card">
            <header><span className="skel" style={{ width: 180, height: 18 }} aria-hidden="true" /></header>
            <div className="body"><Esqueleto lineas={lineas} /></div>
          </section>
        ))}
      </div>
    </>
  )
}
