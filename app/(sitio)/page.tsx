import Link from 'next/link'
import { BannerSponsors, FranjaPresentadoPor } from '@/components/sponsors/sponsors'
import { HeroPortada } from '@/components/tv/hero'
import { CartelJornadas } from '@/components/tv/cartel-jornadas'
import { BandaCampeones, CartelCampeones } from '@/components/tv/campeones'
import { Marcador } from '@/components/tv/marcador'
import { SelectorTablas } from '@/components/tv/selector-tablas'
import { SancionesTV } from '@/components/tv/sanciones'
import { InstagramTV } from '@/components/tv/instagram'
import { ReglasYUbicacion } from '@/components/tv/info'
import { BloqueArranca } from '@/components/tv/arranca'
import {
  getArranque, getConfigValor, getInstagramPosts, getPestanasTablas, getProximasJornadas, getResumenPortada,
  getSanciones, getSponsorsActivos, getTemporadaDePagina, getTextosSitio, seccionVisible,
} from '@/lib/datos'

// Portada "Transmisión": cinta (en el layout), hero con próximas jornadas,
// sponsor, última fecha + tablas, campeones, Instagram, reglas y ubicación.
export default async function HomePage() {
  // Qué temporada se muestra (lib/temporadas.ts): la en juego, o la última con
  // resultados. Si la en juego todavía no tiene partidos (o se publicó una
  // nueva vacía), arriba va "Arranca el…" y abajo la última temporada con
  // datos, rotulada.
  const [enJuego, conDatos, arranque] = await Promise.all([getTemporadaDePagina(null), getTemporadaDePagina(null, 'partidos'), getArranque()])
  const datos = conDatos ?? enJuego
  const rotular = Boolean(arranque) || datos !== enJuego
  const [textos, pestanas, resumen, jornadas, instagram, sanciones, sponsors, verInstagram, verSanciones, horario] = await Promise.all([
    getTextosSitio(),
    getPestanasTablas(datos),
    getResumenPortada(datos),
    getProximasJornadas(4),
    getInstagramPosts(),
    getSanciones(datos),
    getSponsorsActivos(),
    seccionVisible('instagram'),
    seccionVisible('sanciones'),
    getConfigValor<{ lugar?: string }>('horarios_fecha'),
  ])

  // El cartel del hero: próximas jornadas; si no hay, los campeones; si
  // tampoco, la última fecha jugada.
  const tituloCampeones = `Campeones${resumen.grupo ? ` ${resumen.grupo.replace(/^Temporada\s+/i, '')}` : ''}`
  const proximas = jornadas.length ? jornadas : arranque?.jornadas ?? []
  const cartel = proximas.length
    ? <CartelJornadas jornadas={proximas} lugarPorDefecto={horario?.lugar} />
    : resumen.campeones.length
      ? <CartelCampeones titulo={tituloCampeones} campeones={resumen.campeones} />
      : resumen.ultimos
        ? <div className="tv-cartel" role="region" aria-label={`Fecha ${resumen.ultimos.fecha}`}><div className="top"><span>Fecha {resumen.ultimos.fecha}</span><span>Final</span></div>
            <div style={{ padding: 12 }}>{resumen.ultimos.partidos.slice(0, 4).map(p => <Marcador key={p.id} local={p.local} visitante={p.visitante} sl={p.sl} sv={p.sv} />)}</div></div>
        : null

  const fecha = resumen.ultimos ?? null
  const proxima = !fecha ? resumen.proximos : null

  return (
    <>
      <HeroPortada textos={textos} cartel={cartel} />

      {/* Sponsor VIP: cartel "Presentado por" (no aparece si no hay) */}
      <FranjaPresentadoPor sponsors={sponsors.filter(s => s.nivel === 'vip')} />

      {/* La temporada que arranca: fecha, próximas jornadas y equipos inscriptos */}
      {arranque && <div className="tv-wrap tv-sec"><BloqueArranca arranque={arranque} compacto={proximas.length > 0} /></div>}

      {rotular && datos && <div className="tv-wrap tv-sec" style={{ paddingTop: 48 }}><span className="tv-rotulo-temporada">{datos}</span></div>}
      <section className="tv-wrap tv-sec tv-cols" style={rotular ? { paddingTop: 8 } : undefined}>
        <div>
          {fecha && <>
            <h2 className="tv-h2">Fecha {fecha.fecha}</h2>
            {fecha.partidos.map(p => (
              <div key={p.id}>
                <Marcador local={p.local} visitante={p.visitante} sl={p.sl} sv={p.sv} />
                {p.mvp && <div className="tv-marcador-extra"><span>MVP: <b style={{ color: 'var(--tv-ink)' }}>{p.mvp}</b></span></div>}
              </div>
            ))}
          </>}
          {proxima && proxima.partidos.length > 0 && <>
            <h2 className="tv-h2">Fecha {proxima.fecha}</h2>
            {proxima.partidos.map(p => (
              <div key={p.id}>
                {p.hora && <div className="tv-hora">{p.hora}</div>}
                <Marcador local={p.local} visitante={p.visitante} />
              </div>
            ))}
          </>}
          {(fecha || proxima) && <p style={{ margin: '4px 0 0' }}><Link className="tv-enlace" href="/fixture">Ver el fixture completo</Link></p>}
          {verSanciones && <SancionesTV sanciones={sanciones} />}
        </div>
        <div>
          <h2 className="tv-h2">Tablas</h2>
          <SelectorTablas pestanas={pestanas} chica idBase="portada" />
        </div>
      </section>

      <BandaCampeones titulo={tituloCampeones} campeones={proximas.length ? resumen.campeones : []} />

      {/* Banner de sponsors entre secciones (no aparece si no hay) */}
      <BannerSponsors sponsors={sponsors.filter(s => s.nivel === 'banner')} />

      {verInstagram && <InstagramTV posts={instagram} />}

      <ReglasYUbicacion textos={textos} />
      <div style={{ height: 64 }} />
    </>
  )
}
