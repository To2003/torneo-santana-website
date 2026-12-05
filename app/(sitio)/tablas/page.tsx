import { TablasTabs } from '@/components/tablas/tablas-tabs'
import { getNombreGrupoVisible, getPestanasTablas } from '@/lib/datos'

export const metadata = {
  title: 'Tablas | Torneo Santana',
  description: 'Tablas de zonas, Copa de Oro/Plata y llaves de Playoff/Playout del Torneo Santana de voley.'
}

export default async function TablasPage() {
  const [pestanas, grupo] = await Promise.all([getPestanasTablas(), getNombreGrupoVisible()])

  return (
    <div className="min-h-screen">
      <section className="bg-gradient-to-br from-torneo-navy via-torneo-primary to-torneo-primary-dark py-12">
        <div className="mx-auto max-w-7xl px-4 text-center">
          <h1 className="text-4xl font-black uppercase tracking-tight text-white md:text-5xl">
            Tablas <span className="text-torneo-accent">del Torneo</span>
          </h1>
          {grupo && <p className="mt-4 text-lg text-white/70">{grupo}</p>}
        </div>
      </section>

      <section className="bg-court py-12">
        <div className="relative mx-auto max-w-5xl px-4">
          <TablasTabs pestanas={pestanas} />
        </div>
      </section>
    </div>
  )
}
