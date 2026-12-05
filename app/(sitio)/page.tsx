import { Hero } from '@/components/home/hero'
import { TablaPosiciones } from '@/components/home/tabla-posiciones'
import { UltimosMVPs } from '@/components/home/ultimos-mvps'
import { SancionesCard } from '@/components/home/sanciones-card'
import { InfoTorneo } from '@/components/home/info-torneo'
import { InstagramCarousel } from '@/components/home/instagram-carousel'
import { BannerSponsors, FranjaPresentadoPor } from '@/components/sponsors/sponsors'
import { ResumenPortada } from '@/components/home/resumen-portada'
import { Aparecer } from '@/components/shared/movimiento'
import {
  getTextosSitio,
  getPestanasTablas,
  getUltimosMVPs,
  getEquipos,
  getInstagramPosts,
  getSanciones,
  getSponsorsActivos,
  getResumenPortada,
  seccionVisible
} from '@/lib/datos'

export default async function HomePage() {
  const [textos, pestanas, ultimosMVPs, equipos, instagramPosts, sanciones, sponsors, verInstagram, verSanciones, resumen] = await Promise.all([
    getTextosSitio(),
    getPestanasTablas(),
    getUltimosMVPs(),
    getEquipos(),
    getInstagramPosts(),
    getSanciones(),
    getSponsorsActivos(),
    seccionVisible('instagram'),
    seccionVisible('sanciones'),
    getResumenPortada()
  ])

  // Lo que se juega actualmente (clasificación, copas o llaves), apilado
  const enJuego = pestanas.filter(p => p.enJuego)
  const tablasActuales = {
    titulo: 'Disputando actualmente',
    tablas: enJuego.flatMap(p => (p.tabla ? [p.tabla] : [])),
    llaves: enJuego.flatMap(p => (p.llave ? [p.llave] : []))
  }

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <Hero textos={textos} />

      {/* Sponsors VIP: "Presentado por" (no aparece si no hay) */}
      <FranjaPresentadoPor sponsors={sponsors.filter(s => s.nivel === 'vip')} />

      {/* Próxima fecha, líderes y últimos resultados */}
      <ResumenPortada datos={resumen} />

      {/* Main Content */}
      <section className="bg-court py-8">
        <div className="relative mx-auto max-w-7xl px-4">
          <div className="grid gap-6 lg:grid-cols-3">
            {/* Tabla de Posiciones - 2 columnas en desktop */}
            <div className="min-w-0 lg:col-span-2">
              <TablaPosiciones titulo={tablasActuales.titulo} tablas={tablasActuales.tablas} llaves={tablasActuales.llaves} />
            </div>

            {/* Sidebar - Ultimos MVPs y Sanciones */}
            <div className="min-w-0 space-y-6 lg:col-span-1">
              <UltimosMVPs
                partidos={ultimosMVPs}
                equipos={equipos}
              />
              {verSanciones && <SancionesCard sanciones={sanciones} />}
            </div>
          </div>
        </div>
      </section>

      {/* Carrusel de Instagram */}
      {/* Banner de sponsors entre secciones (no aparece si no hay) */}
      <BannerSponsors sponsors={sponsors.filter(s => s.nivel === 'banner')} />

      {verInstagram && <Aparecer><InstagramCarousel posts={instagramPosts} /></Aparecer>}

      {/* Info del Torneo */}
      <Aparecer><InfoTorneo textos={textos} /></Aparecer>
    </div>
  )
}