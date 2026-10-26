import { Hero } from '@/components/home/hero'
import { TablaPosiciones, type TablaTorneo } from '@/components/home/tabla-posiciones'
import { UltimosMVPs } from '@/components/home/ultimos-mvps'
import { SancionesCard } from '@/components/home/sanciones-card'
import { InfoTorneo } from '@/components/home/info-torneo'
import { InstagramCarousel } from '@/components/home/instagram-carousel'
import type { Llave } from '@/lib/types'
import {
  getConfiguracion,
  getTablaPosicionesPorGrupo,
  getTablaPosicionesPorTorneo,
  getHabilitacionTorneos,
  getLlaves,
  getUltimosMVPs,
  getEquipos,
  getInstagramPosts,
  getSanciones
} from '@/lib/google-sheets'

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
  const [configSheet, posicionesZona1, posicionesZona2, copaDeOro, copaDePlata, llaves, habilitacion, ultimosMVPs, equipos, instagramPosts, sanciones] = await Promise.all([
    getConfiguracion(),
    getTablaPosicionesPorGrupo('1'),
    getTablaPosicionesPorGrupo('2'),
    getTablaPosicionesPorTorneo('copaDeOro'),
    getTablaPosicionesPorTorneo('copaDePlata'),
    getLlaves(),
    getHabilitacionTorneos(),
    getUltimosMVPs(),
    getEquipos(),
    getInstagramPosts(),
    getSanciones()
  ])

  // Torneo que se juega actualmente: el último que esté habilitado
  const tablasActuales: { titulo: string; tablas: TablaTorneo[]; llaves?: Llave[] } = habilitacion.playoff
    ? { titulo: 'Disputando actualmente', tablas: [], llaves: [llaves.playoff, llaves.playout] }
    : habilitacion.copaDeOro
      ? { titulo: 'Disputando actualmente', tablas: [{ titulo: 'Copa de Oro', posiciones: copaDeOro, variante: 'oro' }, { titulo: 'Copa de Plata', posiciones: copaDePlata, variante: 'plata' }] }
      : { titulo: 'Disputando actualmente', tablas: [{ titulo: 'Zona 1', posiciones: posicionesZona1, corte: { posicion: 4, etiqueta: 'Los 4 primeros de cada zona pasan a Copa de Oro' } }, { titulo: 'Zona 2', posiciones: posicionesZona2, corte: { posicion: 4, etiqueta: 'Los 4 primeros de cada zona pasan a Copa de Oro' } }] }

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
      <Hero config={config} />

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
              <SancionesCard sanciones={sanciones} />
            </div>
          </div>
        </div>
      </section>

      {/* Carrusel de Instagram */}
      <InstagramCarousel posts={instagramPosts} />

      {/* Info del Torneo */}
      <InfoTorneo config={config} />
    </div>
  )
}