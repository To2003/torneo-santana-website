import { Encabezado } from '@/components/admin/shell'
import { exigirRol } from '@/lib/admin/servidor'

export const metadata = { title: 'Lista de buena fe · Panel' }

export default async function Pagina() {
  await exigirRol('admin')
  return (
    <>
      <Encabezado titulo="Lista de buena fe" />
      <div className="wrap">
        <div className="card"><div className="body"><p className="hint" style={{ margin: 0 }}>Esta pantalla todavía no está lista.</p></div></div>
      </div>
    </>
  )
}
