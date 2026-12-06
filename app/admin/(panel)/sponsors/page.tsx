import { exigirRol } from '@/lib/admin/servidor'
import { getPantallaSponsors } from '@/lib/admin/datos'
import { createSessionClient } from '@/lib/supabase/sesion'
import { SponsorsPantalla } from '@/components/admin/sponsors/sponsors-pantalla'

export const metadata = { title: 'Sponsors · Panel' }

export default async function Pagina() {
  await exigirRol('admin')
  return <SponsorsPantalla {...await getPantallaSponsors(await createSessionClient())} />
}
