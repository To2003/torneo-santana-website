import Link from 'next/link'
import { CalendarDays, Crown, ListOrdered, MapPin } from 'lucide-react'
import type { ResumenPortada as Datos } from '@/lib/datos'
import { TeamAvatar } from '@/components/shared/team-avatar'
import { Estrellas } from '@/components/shared/estrellas'
import { Contador } from '@/components/shared/movimiento'

// Banda debajo del hero: lo que busca quien entra un domingo a la noche
// (próxima fecha, quién va primero, cómo salieron los últimos partidos).
export function ResumenPortada({ datos }: { datos: Datos }) {
  const { proxima, horario, lideres, campeones, ultimos, cifras } = datos
  const terminada = !proxima

  return (
    <section aria-label="Resumen del torneo" className="relative overflow-hidden bg-torneo-primary-dark">
      <div aria-hidden="true" className="lineas-cancha pointer-events-none absolute inset-0 opacity-40" style={{ backgroundSize: '100% 100%, 100% 56px' }} />
      <div className="relative mx-auto max-w-7xl px-4 py-8">
        {/* Cifras */}
        <dl className="mb-6 grid grid-cols-3 gap-3 text-center">
          {[['Fechas jugadas', cifras.fechas], ['Partidos', cifras.partidos], ['Equipos', cifras.equipos]].map(([nombre, valor]) => (
            <div key={nombre as string} className="rounded-xl bg-white/5 px-2 py-3 ring-1 ring-white/10">
              <dd className="text-3xl font-black text-torneo-accent md:text-4xl"><Contador valor={valor as number} /></dd>
              <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/60">{nombre}</dt>
            </div>
          ))}
        </dl>

        <div className="grid gap-4 md:grid-cols-3">
          {/* Próxima fecha, o campeones si terminó */}
          <Tarjeta titulo={terminada ? 'Campeones' : 'Próxima fecha'} icono={terminada ? <Crown className="h-4 w-4" /> : <CalendarDays className="h-4 w-4" />}>
            {terminada ? (
              campeones.length ? (
                <ul className="space-y-2.5">
                  {campeones.map(c => (
                    <li key={c.torneo} className="flex items-center gap-3">
                      <TeamAvatar nombre={c.equipo.nombre} colorPrimario={c.equipo.colorPrimario} logo={c.equipo.logo} className="h-10 w-10 shrink-0" textClassName="text-xs" />
                      <span className="min-w-0">
                        <Link href={`/equipos/${c.equipo.slug}`} className="block truncate font-bold text-white hover:underline">{c.equipo.nombre}</Link>
                        <span className="text-xs text-white/60">{c.torneo}</span>
                      </span>
                      <Estrellas titulos={[`Campeón ${c.torneo}`]} className="ml-auto" />
                    </li>
                  ))}
                </ul>
              ) : <p className="text-sm text-white/70">La temporada terminó. ¡Gracias por jugar!</p>
            ) : (
              <div>
                <p className="text-4xl font-black uppercase leading-none text-white">Fecha {proxima.numero}</p>
                <p className="mt-2 text-sm font-semibold text-torneo-accent">
                  {[horario.dia && capitalizar(horario.dia), horario.desde ? `desde las ${horario.desde}` : proxima.hora ? `primer partido ${proxima.hora}` : null].filter(Boolean).join(' · ')}
                </p>
                {horario.lugar && <p className="mt-1 flex items-center gap-1.5 text-sm text-white/70"><MapPin className="h-3.5 w-3.5 shrink-0" />{horario.lugar}</p>}
                <Link href="/fixture" className="mt-3 inline-block text-sm font-semibold text-white underline decoration-torneo-accent decoration-2 underline-offset-4">
                  Ver los {proxima.partidos} partidos
                </Link>
              </div>
            )}
          </Tarjeta>

          {/* Líderes del torneo en juego */}
          <Tarjeta titulo="Líderes" icono={<ListOrdered className="h-4 w-4" />}>
            {lideres.length ? (
              <ul className="space-y-2.5">
                {lideres.map(l => (
                  <li key={l.titulo} className="flex items-center gap-3">
                    <TeamAvatar nombre={l.equipo.nombre} colorPrimario={l.equipo.colorPrimario} logo={l.equipo.logo} className="h-10 w-10 shrink-0" textClassName="text-xs" />
                    <span className="min-w-0 flex-1">
                      <Link href={`/equipos/${l.equipo.slug}`} className="block truncate font-bold text-white hover:underline">{l.equipo.nombre}</Link>
                      <span className="text-xs text-white/60">{l.titulo}</span>
                    </span>
                    <span className="rounded-full bg-torneo-accent px-2.5 py-0.5 text-sm font-black tabular-nums text-torneo-primary-dark">{l.pts}</span>
                  </li>
                ))}
              </ul>
            ) : <p className="text-sm text-white/70">Las tablas están en <Link href="/tablas" className="underline">Tablas</Link>.</p>}
          </Tarjeta>

          {/* Últimos resultados */}
          <Tarjeta titulo={ultimos ? `Últimos resultados · Fecha ${ultimos.fecha}` : 'Últimos resultados'} icono={<CalendarDays className="h-4 w-4" />}>
            {ultimos && ultimos.partidos.length ? (
              <ul className="divide-y divide-white/10">
                {ultimos.partidos.slice(0, 4).map(p => {
                  const ganaLocal = p.sl > p.sv
                  return (
                    <li key={p.id} className="flex items-center gap-2 py-1.5 text-sm">
                      <span className={`min-w-0 flex-1 truncate text-right ${ganaLocal ? 'font-bold text-white' : 'text-white/65'}`}>{p.local.nombre}</span>
                      <span className="shrink-0 rounded bg-white/10 px-2 py-0.5 font-black tabular-nums text-white">{p.sl}-{p.sv}</span>
                      <span className={`min-w-0 flex-1 truncate ${!ganaLocal ? 'font-bold text-white' : 'text-white/65'}`}>{p.visitante.nombre}</span>
                    </li>
                  )
                })}
              </ul>
            ) : <p className="text-sm text-white/70">Todavía no hay resultados.</p>}
            {ultimos && ultimos.partidos.length > 4 && (
              <Link href="/fixture" className="mt-2 inline-block text-sm font-semibold text-white underline decoration-torneo-accent decoration-2 underline-offset-4">Ver todos</Link>
            )}
          </Tarjeta>
        </div>
      </div>
    </section>
  )
}

function Tarjeta({ titulo, icono, children }: { titulo: string; icono: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl bg-white/[0.07] p-4 ring-1 ring-white/15 backdrop-blur-sm">
      <h2 className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-torneo-accent">{icono}{titulo}</h2>
      {children}
    </div>
  )
}

function capitalizar(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1)
}
