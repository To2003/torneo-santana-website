import Link from 'next/link'
import { cn } from '@/lib/utils'
import { TeamAvatar } from '@/components/shared/team-avatar'
import { EncabezadoTabla } from '@/components/shared/tabla-simple'
import type { CruceLlave, Llave, ParticipanteCruce, RondaLlave } from '@/lib/types'

// Círculo de puesto en la clasificación final, mismos colores que el podio de las tablas
const COLOR_PUESTO: Record<number, string> = {
  1: 'bg-[#f5c518] text-[#4a3500]',
  2: 'bg-[#c3ccd8] text-[#2d3748]',
  3: 'bg-[#e07b24] text-white'
}

export function LlaveView({ llave }: { llave: Llave }) {
  return (
    <div className="overflow-hidden rounded-xl bg-white shadow-lg ring-1 ring-black/5">
      <EncabezadoTabla
        titulo={llave.titulo}
        detalle={llave.descripcion}
        variante={llave.id === 'playoff' ? 'oro' : 'plata'}
      />

      <div className="space-y-6 bg-slate-50 p-4 md:p-5">
        <Rondas rondas={llave.rondas} />

        <div className="border-t border-dashed border-slate-300 pt-5">
          <p className="mb-3 text-sm text-slate-500">
            Los que pierden en cuartos siguen jugando por el 5° puesto.
          </p>
          <Rondas rondas={llave.puestos} />
        </div>

        {llave.clasificacion.length > 0 && <Clasificacion clasificacion={llave.clasificacion} />}
      </div>
    </div>
  )
}

// En mobile una ronda debajo de la otra; desde md, una columna por ronda como una llave
const COLUMNAS_RONDAS: Record<number, string> = { 2: 'md:grid-cols-2', 3: 'md:grid-cols-3' }

function Rondas({ rondas }: { rondas: RondaLlave[] }) {
  return (
    <div className={cn('grid gap-5 md:gap-4', COLUMNAS_RONDAS[rondas.length])}>
      {rondas.map(ronda => (
        <section key={ronda.nombre} className="flex flex-col">
          <h3 className="mb-2 text-sm font-semibold text-torneo-primary-dark">{ronda.nombre}</h3>
          <div className="flex flex-1 flex-col justify-around gap-3">
            {ronda.cruces.map(cruce => <Cruce key={cruce.id} cruce={cruce} />)}
          </div>
        </section>
      ))}
    </div>
  )
}

function Cruce({ cruce }: { cruce: CruceLlave }) {
  const { partido, local, visitante } = cruce
  const sinRival = local.libre || visitante.libre
  const definidos = Boolean(local.equipo && visitante.equipo)
  const esFinal = cruce.id === 'f'

  let detalle = ''
  if (sinRival) detalle = 'Sin rival'
  else if (partido?.jugado) detalle = `Fecha ${partido.fecha}`
  else if (partido) detalle = [`Fecha ${partido.fecha}`, partido.hora].filter(Boolean).join(', ')
  else if (definidos) detalle = 'Horario a confirmar'

  return (
    <article
      className={cn(
        'rounded-lg bg-white ring-1',
        esFinal ? 'ring-2 ring-torneo-accent' : 'ring-slate-200'
      )}
    >
      <header className="flex items-baseline justify-between gap-2 border-b border-slate-100 px-3 py-1.5 text-xs">
        <span className="font-semibold text-slate-600">{cruce.titulo}</span>
        {detalle && <span className="text-slate-400">{detalle}</span>}
      </header>
      <Lado participante={local} cruce={cruce} />
      <Lado participante={visitante} cruce={cruce} />
    </article>
  )
}

function Lado({ participante, cruce }: { participante: ParticipanteCruce; cruce: CruceLlave }) {
  const { equipo, semilla, libre, origen, sets } = participante
  const hayGanador = Boolean(cruce.ganadorId)
  const gano = equipo && cruce.ganadorId === equipo.id
  const perdio = hayGanador && !gano

  if (libre) {
    return (
      <div className="flex h-11 items-center px-3 text-sm text-slate-400">
        Libre, pasa directo
      </div>
    )
  }

  if (!equipo) {
    return (
      <div className="flex h-11 items-center gap-2.5 px-3 text-sm text-slate-400">
        <span aria-hidden="true" className="h-7 w-7 shrink-0 rounded-full border border-dashed border-slate-300" />
        <span className="truncate">{origen}</span>
      </div>
    )
  }

  return (
    <div className={cn('flex h-11 items-center gap-2.5 px-3', perdio && 'opacity-55')}>
      <span className="w-5 shrink-0 text-right text-xs tabular-nums text-slate-400" title={`${semilla}° de la Copa`}>
        {semilla}°
      </span>
      <Link
        href={`/equipos/${equipo.slug}`}
        title={equipo.nombre}
        className="flex min-w-0 flex-1 items-center gap-2 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-[#1f4e78]"
      >
        <TeamAvatar
          nombre={equipo.nombre}
          colorPrimario={equipo.colorPrimario}
          logo={equipo.logo}
          className="h-7 w-7 shrink-0"
          textClassName="text-[10px]"
        />
        <span
          className={cn(
            'truncate text-sm decoration-torneo-accent decoration-2 underline-offset-4 hover:underline',
            gano ? 'font-bold text-torneo-primary-dark' : 'font-medium text-slate-700'
          )}
        >
          {equipo.nombre}
        </span>
      </Link>
      {sets !== undefined && (
        <span className={cn('w-5 shrink-0 text-center text-base tabular-nums', gano ? 'font-black text-torneo-primary-dark' : 'text-slate-500')}>
          {sets}
        </span>
      )}
    </div>
  )
}

function Clasificacion({ clasificacion }: { clasificacion: Llave['clasificacion'] }) {
  return (
    <div className="border-t border-dashed border-slate-300 pt-5">
      <h3 className="mb-3 text-sm font-semibold text-torneo-primary-dark">Posiciones finales</h3>
      <ol className="grid gap-2 sm:grid-cols-2">
        {clasificacion.map(({ puesto, equipo }) => (
          <li key={equipo.id} className="flex items-center gap-3 rounded-lg bg-white px-3 py-2 ring-1 ring-slate-200">
            <span className={cn('inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-bold', COLOR_PUESTO[puesto] ?? 'bg-slate-100 text-slate-500')}>
              {puesto}
            </span>
            <Link href={`/equipos/${equipo.slug}`} className="flex min-w-0 items-center gap-2 text-sm font-semibold text-slate-800 hover:underline decoration-torneo-accent decoration-2 underline-offset-4">
              <TeamAvatar nombre={equipo.nombre} colorPrimario={equipo.colorPrimario} logo={equipo.logo} className="h-7 w-7 shrink-0" textClassName="text-[10px]" />
              <span className="truncate">{equipo.nombre}</span>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  )
}
