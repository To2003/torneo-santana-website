import Link from 'next/link'
import { Escudo } from '@/components/tv/escudo'
import { Estrellas } from '@/components/shared/estrellas'
import type { TablaGrupo } from '@/lib/types'

const COLUMNAS: { sigla: string; nombre: string; campo: 'pj' | 'pg' | 'pp' | 'g2' | 'p3' }[] = [
  { sigla: 'PJ', nombre: 'Partidos jugados', campo: 'pj' },
  { sigla: 'PG', nombre: 'Partidos ganados', campo: 'pg' },
  { sigla: 'PP', nombre: 'Partidos perdidos', campo: 'pp' },
  { sigla: 'G2', nombre: 'Bonus por ganar 2 a 0', campo: 'g2' },
  { sigla: 'P3', nombre: 'Bonus por perder 1 a 2', campo: 'p3' },
]

// Tabla de posiciones como gráfico de TV. Los números vienen tal cual de
// v_posiciones: acá no se suma ni se ordena nada.
// - posición en bloque (naranja si clasifica), escudo, nombre en Barlow,
//   números en Inter tabular, puntos en amarillo grande;
// - línea naranja-amarilla de corte después del último que clasifica;
// - en el celular quedan fijos #, Equipo y Pts y el resto se desliza adentro
//   de la tabla (nunca la página).
// chica: la versión de la portada (#, equipo, PJ y Pts).
export function TablaTV({ tabla, chica }: { tabla: TablaGrupo; chica?: boolean }) {
  const corte = tabla.corte?.posicion
  const columnas = chica ? COLUMNAS.slice(0, 1) : COLUMNAS
  const conDescuento = tabla.posiciones.some(p => p.puntosDescontados > 0)
  const campeon = tabla.posiciones.some(p => p.equipo.titulos?.length)

  if (tabla.posiciones.length === 0) return <p className="tv-vacio">Todavía no hay posiciones.</p>

  return (
    <>
      <div className={`tv-tabla-marco${chica ? '' : ' desliza'}`} tabIndex={chica ? undefined : 0} aria-label={chica ? undefined : `Tabla de ${tabla.titulo}`}>
        <table className={`tv-tabla${chica ? ' chica' : ''}`}>
          <caption className="sr-only">Posiciones de {tabla.titulo}</caption>
          <thead>
            <tr>
              <th scope="col" className="pos-h"><abbr title="Posición">#</abbr></th>
              <th scope="col" className="eq">Equipo</th>
              {columnas.map(c => <th key={c.campo} scope="col"><abbr title={c.nombre}>{c.sigla}</abbr></th>)}
              {!chica && conDescuento && <th scope="col"><abbr title="Puntos descontados por sanciones">Desc.</abbr></th>}
              <th scope="col" className="pts-h"><abbr title="Puntos">Pts</abbr></th>
            </tr>
          </thead>
          <tbody>
            {tabla.posiciones.map((p, i) => {
              const clasifica = corte !== undefined && p.posicion <= corte
              const filas = [(
                <tr key={p.equipo.id} className={clasifica ? 'clasifica' : undefined}>
                  <td className="pos">{p.posicion}</td>
                  <td className="eq">
                    <Link href={`/equipos/${p.equipo.slug}`}>
                      <Escudo equipo={p.equipo} tamano={28} />
                      <span className="nm tv-corta">{p.equipo.nombre}</span>
                      <Estrellas titulos={p.equipo.titulos} dentroDeEnlace />
                    </Link>
                  </td>
                  {columnas.map(c => <td key={c.campo}>{p[c.campo]}</td>)}
                  {!chica && conDescuento && <td className={p.puntosDescontados ? 'neg' : undefined}>{p.puntosDescontados ? `−${p.puntosDescontados}` : '–'}</td>}
                  <td className="pts">{p.pts}</td>
                </tr>
              )]
              // La línea de corte, después del último que clasifica
              if (corte !== undefined && p.posicion === corte && i < tabla.posiciones.length - 1) {
                filas.push(<tr key="corte" className="corte" aria-hidden="true"><td colSpan={99}><div /></td></tr>)
              }
              return filas
            })}
          </tbody>
        </table>
      </div>
      {(corte !== undefined || campeon) && (
        <div className="tv-leyenda">
          {corte !== undefined && <span><i aria-hidden="true" />{tabla.corte!.etiqueta}</span>}
          {campeon && <span><span className="tv-estrella" aria-hidden="true">★</span> Campeón</span>}
        </div>
      )}
    </>
  )
}
