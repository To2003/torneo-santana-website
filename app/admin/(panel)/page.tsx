import { redirect } from 'next/navigation'

// La pantalla que más se usa es la carga de fecha: arranca ahí
export default function AdminInicio() {
  redirect('/admin/fecha')
}
