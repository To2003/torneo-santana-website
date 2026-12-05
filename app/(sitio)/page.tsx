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
  getConfiguracion,
  getPestanasTablas,
  getUltimosMVPs,
  getEquipos,
  getInstagramPosts,
  getSanciones,
  getSponsorsActivos,
  getResumenPortada,
  seccionVisible
} from '@/lib/datos'

// Datos de respaldo oficiales por si el Sheets falla, viene vacío o está desactualizado
const configRespaldo = {
  nombre: 'Torneo Santana',
  descripcion: 'El torneo de voley mixto mas emocionante de la zona. Competencia amateur los días sábados.',
  reglas: [
    'Partido Ganado: 4 puntos',
    'Bonus por partido ganado en 2 sets (2-0): 2 puntos',
    'Partido perdido: 1 punto',
    'Bonus por partido perdido en 3 sets (1-2): 1 punto',
    'Torneo de voley MIXTO: mínimo 3 mujeres en cancha en todo momento'
  ],
  ubicacion: 'Maestro Santana 335, B1642 BQH, Provincia de Buenos Aires',
  googleMapsUrl: 'https://maps.google.com/?q=Maestro+Santana+310,+B1642+BQH,+Provincia+de+Buenos+Aires',
  fechaInicio: 'Clausura 2026',
  fechaFin: 'Diciembre a confirmar'
}

export default async function HomePage() {
  const [configSheet, pestanas, ultimosMVPs, equipos, instagramPosts, sanciones, sponsors, verInstagram, verSanciones, resumen] = await Promise.all([
    getConfiguracion(),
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

  // LÓGICA DE SEGURIDAD: Si el Sheets viene vacío o sin reglas, inyectamos el respaldo oficial
  const config = {
    nombre: configSheet?.nombre || configRespaldo.nombre,
    descripcion: configSheet?.descripcion || configRespaldo.descripcion,
    ubicacion: configSheet?.ubicacion || configRespaldo.ubicacion,
    googleMapsUrl: configSheet?.googleMapsUrl || configRespaldo.googleMapsUrl,
    fechaInicio: configSheet?.fechaInicio || configRespaldo.fechaInicio,
    fechaFin: configSheet?.fechaFin || configRespaldo.fechaFin,
    // Si la lista de reglas del excel está vacía, mete las 6 reglas oficiales automáticamente
    reglas: configSheet?.reglas && configSheet.reglas.length > 0
      ? configSheet.reglas
      : configRespaldo.reglas
  }

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <Hero config={config} temporada={resumen.grupo} />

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
      <Aparecer><InfoTorneo config={config} /></Aparecer>
    </div>
  )
}