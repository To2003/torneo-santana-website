import { notFound } from 'next/navigation'
import { Shell } from '@/components/admin/shell'
import { createPublicClient } from '@/lib/supabase/server'
import { publicUrl } from '@/lib/supabase/storage'
import { getCargaFecha, getPantallaPlantel, getPantallaSanciones, getPantallaTorneos } from '@/lib/admin/datos'
import { CargaFechaPantalla } from '@/components/admin/fecha/carga-fecha'
import { TorneosPantalla } from '@/components/admin/torneos/torneos-pantalla'
import { EquiposPantalla } from '@/components/admin/equipos/equipos-pantalla'
import { JugadoresPantalla } from '@/components/admin/jugadores/jugadores-pantalla'
import { SancionesPantalla } from '@/components/admin/sanciones/sanciones-pantalla'
import { PlataPantalla } from '@/components/admin/pagos/plata-pantalla'
import { getEquiposAdmin, getPantallaPlayoffs, getPantallaTienda, getTorneos } from '@/lib/admin/datos'
import { SponsorsPantalla } from '@/components/admin/sponsors/sponsors-pantalla'
import { TiendaPantalla } from '@/components/admin/tienda/tienda-pantalla'
import { AjustesPantalla } from '@/components/admin/ajustes/ajustes-pantalla'
import { PantallaCargando } from '@/components/admin/cargando'
import { TiendaCatalogo } from '@/components/tienda/tienda-catalogo'
import { SelectorTemporada } from '@/components/tv/selector-temporada'
import { BloqueArranca } from '@/components/tv/arranca'
import { getEquipos } from '@/lib/datos'
import { TiraSponsors } from '@/components/sponsors/sponsors'
import { Pie } from '@/components/tv/pie'
import type { Sponsor } from '@/lib/types'
import { CartProvider } from '@/components/tienda/cart-context'
import '@/styles/transmision.css'
import { PlayoffsPantalla } from '@/components/admin/playoffs/playoffs-pantalla'

// VISTA PREVIA LOCAL del panel, para revisar pantallas sin una sesión de admin.
// - Solo existe si el servidor corre con ADMIN_VISTA_PREVIA=1 (en Vercel no
//   está definida: la ruta da 404).
// - Lee con la clave anónima (solo tablas públicas) y las pantallas reciben
//   soloLectura: no guardan nada.
export default async function VistaPrevia({ params, searchParams }: {
  params: Promise<{ pantalla: string }>
  searchParams: Promise<{ torneo?: string; fecha?: string }>
}) {
  if (process.env.ADMIN_VISTA_PREVIA !== '1') notFound()
  const { pantalla } = await params
  const sp = await searchParams
  const sb = createPublicClient()

  let contenido: React.ReactNode
  if (pantalla === 'fecha') {
    const datos = await getCargaFecha(sb, sp.torneo ? Number(sp.torneo) : undefined, sp.fecha ? Number(sp.fecha) : undefined)
    contenido = <CargaFechaPantalla {...datos} soloLectura rutaBase="/admin/vista-previa/fecha" />
  } else if (pantalla === 'torneos') {
    contenido = <TorneosPantalla {...await getPantallaTorneos(sb)} soloLectura />
  } else if (pantalla === 'equipos' || pantalla === 'jugadores') {
    const datos = await getPantallaPlantel(sb, sp.torneo ? Number(sp.torneo) : undefined)
    const ruta = `/admin/vista-previa/${pantalla}`
    contenido = pantalla === 'equipos'
      ? <EquiposPantalla key={datos.torneo?.id} {...datos} soloLectura rutaBase={ruta} />
      : <JugadoresPantalla key={datos.torneo?.id} {...datos} soloLectura rutaBase={ruta} />
  } else if (pantalla === 'sanciones') {
    const datos = await getPantallaSanciones(sb, sp.torneo ? Number(sp.torneo) : undefined)
    contenido = <SancionesPantalla key={datos.torneo?.id} {...datos} soloLectura rutaBase="/admin/vista-previa/sanciones" />
  } else if (pantalla === 'pagos') {
    // Plata es privada: la clave anon no la lee. Datos de EJEMPLO inventados.
    const [torneos, equipos] = await Promise.all([getTorneos(sb), getEquiposAdmin(sb)])
    const [a, b, c] = equipos
    contenido = <PlataPantalla soloLectura torneos={torneos} equipos={equipos}
      deudas={[
        { equipo_id: a.id, equipo: a.nombre, cargado: 100000, pagado: 50000, saldo: 50000, comprobantes_pendientes: 1 },
        { equipo_id: b.id, equipo: b.nombre, cargado: 100000, pagado: 100000, saldo: 0, comprobantes_pendientes: 0 },
        { equipo_id: c.id, equipo: c.nombre, cargado: 100000, pagado: 25000, saldo: 75000, comprobantes_pendientes: 0 },
      ]}
      comprobantes={[
        { id: 1, equipo_id: a.id, creado_en: '2026-12-01T20:00:00Z', monto: 25000, metodo: 'transferencia', nota: 'Fecha 9', estado: 'pendiente', revisado_en: null, archivo_path: null, fecha_pago: '2026-12-01', motivo_rechazo: null },
        { id: 2, equipo_id: c.id, creado_en: '2026-11-25T20:00:00Z', monto: 25000, metodo: 'transferencia', nota: null, estado: 'rechazado', revisado_en: null, archivo_path: null, fecha_pago: '2026-11-25', motivo_rechazo: 'No se lee el monto' },
      ]}
      cargos={[
        { id: 1, equipo_id: a.id, torneo_id: torneos[0]?.id ?? null, creado_en: '2026-11-01', monto: 50000, concepto_id: 1, periodo: 'Fecha 8', vence_el: '2026-11-23' },
        { id: 2, equipo_id: a.id, torneo_id: torneos[0]?.id ?? null, creado_en: '2026-11-08', monto: 50000, concepto_id: 1, periodo: 'Fecha 9', vence_el: '2026-11-30' },
      ]}
      pagos={[{ id: 1, creado_en: '2026-11-20', fecha: '2026-11-20', monto: 50000, metodo: 'efectivo', nota: 'Recibió Chris', cargo_id: 1, referencia: null }]}
      conceptos={[{ id: 1, nombre: 'Cuota por fecha (ejemplo)', activo: true, monto_sugerido: null }]}
      gastos={[{ id: 1, torneo_id: null, fecha: '2026-11-24', monto: 85000, categoria: 'Cancha', descripcion: 'Alquiler (ejemplo)', comprobante_url: null }]}
      inventario={[{ id: 1, item: 'Pelotas (ejemplo)', cantidad: 6, nota: null, estado: 'Bueno' }]}
      tokens={[{ equipo_id: a.id, token: 'token-de-ejemplo', creado_en: '2026-11-01' }]}
      datosPago={{}}
    />
  } else if (pantalla === 'sponsors') {
    // Sponsors se lee con anon; las estadísticas, si no se puede, quedan vacías
    const { data: filas } = await sb.from('sponsors').select('id, nombre, activo, orden, nivel, logo_url, link, texto, boton, desde, hasta')
    const sponsors = (filas ?? []).map(f => ({ ...f, logo: f.logo_url ? publicUrl(f.logo_url) : null }))
    const ejemplo = sponsors.length ? sponsors : [
      { id: 1, nombre: 'Sponsor de ejemplo', activo: true, orden: 1, nivel: 'vip', logo_url: null, logo: null, link: 'https://ejemplo.com', texto: 'Texto corto de ejemplo', boton: 'Ver más', desde: null, hasta: null },
      { id: 2, nombre: 'Otro de ejemplo', activo: false, orden: 2, nivel: 'tira', logo_url: null, logo: null, link: null, texto: null, boton: null, desde: '2027-01-09', hasta: '2027-03-01' },
    ]
    contenido = <SponsorsPantalla soloLectura sponsors={ejemplo} stats={[{ sponsor_id: 1, clics_total: 42, clics_30d: 7 }]} popup={{ activo: false, frecuencia_horas: 24 }} />
  } else if (pantalla === 'tienda') {
    contenido = <TiendaPantalla soloLectura {...await getPantallaTienda(sb)} />
  } else if (pantalla === 'ajustes') {
    const [torneos, { data: config }] = await Promise.all([getTorneos(sb), sb.from('config').select('clave, valor')])
    contenido = <AjustesPantalla soloLectura torneos={torneos}
      config={Object.fromEntries((config ?? []).map(f => [f.clave, f.valor]))}
      admins={[{ user_id: '00000000-0000-0000-0000-000000000000', nombre: 'Admin de ejemplo', rol: 'admin', creado_en: '' }]} />
  } else if (pantalla === 'playoffs') {
    contenido = <PlayoffsPantalla {...await getPantallaPlayoffs(sb)} soloLectura />
  } else if (pantalla === 'sponsors-tira') {
    // Tira de sponsors del pie con logos de EJEMPLO cuadrado, apaisado y vertical
    // (?muchos=1 para probar el deslizamiento), con el pie real abajo
    const svg = (w: number, h: number, color: string, texto: string) =>
      `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" fill="${color}"/><circle cx="${w / 2}" cy="${h / 2}" r="${Math.min(w, h) / 3}" fill="#fff"/><text x="50%" y="50%" font-family="Arial" font-weight="700" font-size="${Math.min(w, h) / 4}" text-anchor="middle" dominant-baseline="middle" fill="${color}">${texto}</text></svg>`)}`
    const base: Sponsor[] = [
      { id: 1, nombre: 'Cuadrado', nivel: 'tira', logo: svg(400, 400, '#c0392b', 'SQ'), link: 'https://ejemplo.com' },
      { id: 2, nombre: 'Apaisado', nivel: 'tira', logo: svg(900, 200, '#1f6e8c', 'WIDE'), link: 'https://ejemplo.com' },
      { id: 3, nombre: 'Vertical', nivel: 'tira', logo: svg(200, 700, '#6b3fa0', 'TALL'), link: 'https://ejemplo.com' },
    ]
    const sp = (await searchParams) as { muchos?: string }
    const lista = sp.muchos ? Array.from({ length: 12 }, (_, i) => ({ ...base[i % 3], id: i + 1, nombre: `${base[i % 3].nombre} ${i + 1}` })) : base
    return (
      <div className="tv"><main style={{ flex: 1 }} /><TiraSponsors sponsors={lista} /><Pie direccion="Maestro Santana 335, Tigre" /></div>
    )
  } else if (pantalla === 'temporadas') {
    // Selector de temporada y bloque "Arranca el…" con una temporada de EJEMPLO
    // (Verano 2027 visible, todavía sin partidos), sin el panel alrededor
    const equipos = (await getEquipos('Temporada 2026')).slice(0, 6)
    return (
      <div className="tv"><div className="tv-wrap" style={{ paddingBlock: 30 }}>
        <SelectorTemporada ruta="/tablas" necesita="inscripciones" actual="Verano 2027" opciones={[
          { grupo: 'Verano 2027', partidos: 0, inscripciones: 6, arranca: '2027-01-09' },
          { grupo: 'Temporada 2026', partidos: 98, inscripciones: 30, arranca: null },
        ]} />
        <BloqueArranca arranque={{ grupo: 'Verano 2027', fecha: '2027-01-09', equipos, jornadas: [
          { dia: '2027-01-09', hora: '13:30', lugar: 'Maestro Santana 335, Tigre', torneo_id: 1, torneo: 'Verano Masculino 2027', categoria: 'masculino', fecha_numero: 1, nota: null },
          { dia: '2027-01-10', hora: '13:30', lugar: 'Maestro Santana 335, Tigre', torneo_id: 2, torneo: 'Verano Femenino 2027', categoria: 'femenino', fecha_numero: 1, nota: null },
        ] }} />
      </div></div>
    )
  } else if (pantalla === 'tienda-sitio') {
    // Las tarjetas de la tienda pública con productos de EJEMPLO (los reales
    // salen del Google Sheet, que este entorno no alcanza). Sin el panel alrededor.
    return (
      <div className="tv"><CartProvider><div className="tv-wrap" style={{ paddingBlock: 30 }}>
        <TiendaCatalogo productos={[
          { id: 'e1', nombre: 'Remera oficial 2026', tipo: 'Indumentaria', precio: 18000, descripcion: 'Algodón peinado, estampa del torneo.', talles: ['S', 'M', 'L', 'XL'], colores: ['Azul', 'Blanca'] },
          { id: 'e2', nombre: 'Pelota Mikasa V200W', tipo: 'Pelotas', precio: 95000, descripcion: 'La oficial de los partidos.', talles: [], colores: [] },
          { id: 'e3', nombre: 'Rodilleras', tipo: 'Accesorios', precio: 22000, descripcion: '', talles: ['M', 'L'], colores: [] },
        ]} />
      </div></CartProvider></div>
    )
  } else if (pantalla === 'cargando') {
    // Cómo se ve el esqueleto de loading.tsx mientras llega una pantalla
    contenido = <PantallaCargando titulo="Tienda e Instagram" />
  } else {
    notFound()
  }

  return <Shell rol="admin" nombre="Vista previa">{contenido}</Shell>
}
