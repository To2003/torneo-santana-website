import { ImageResponse } from 'next/og'
import { getResumenPortada } from '@/lib/datos'

// Imagen para cuando se comparte el link del sitio (WhatsApp, Instagram,
// etc.). Se arma con los datos reales: los campeones si la temporada terminó,
// o la próxima fecha y los líderes si se está jugando.
export const alt = 'Torneo Santana · torneo de vóley mixto'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'
export const revalidate = 3600

export default async function ImagenOpenGraph() {
  let linea1 = 'Tablas, fixture y resultados'
  let linea2 = ''
  let grupo = ''
  try {
    const r = await getResumenPortada()
    grupo = r.grupo ?? ''
    if (!r.proxima && r.campeones.length) {
      linea1 = 'Campeones'
      linea2 = r.campeones.map(c => `${c.equipo.nombre} (${c.torneo})`).join(' · ')
    } else if (r.proxima) {
      linea1 = `Próxima: Fecha ${r.proxima.numero}`
      linea2 = r.lideres.map(l => `${l.equipo.nombre} lidera ${l.titulo}`).join(' · ')
    }
  } catch {
    // Si la base no responde, una imagen genérica: compartir el link nunca falla
  }

  return new ImageResponse(
    (
      <div style={{
        width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center',
        padding: '64px 80px', background: 'linear-gradient(135deg, #1a3a5c 0%, #1a5f7a 55%, #0d2340 100%)', color: 'white',
      }}>
        {grupo && <div style={{ display: 'flex', fontSize: 30, color: '#f5a623', fontWeight: 700, letterSpacing: 4, textTransform: 'uppercase' }}>{grupo}</div>}
        <div style={{ display: 'flex', fontSize: 104, fontWeight: 900, lineHeight: 1, marginTop: 12 }}>
          TORNEO<span style={{ color: '#f5a623', marginLeft: 24 }}>SANTANA</span>
        </div>
        <div style={{ display: 'flex', fontSize: 44, fontWeight: 700, marginTop: 36 }}>{linea1}</div>
        {linea2 && <div style={{ display: 'flex', fontSize: 30, color: 'rgba(255,255,255,0.8)', marginTop: 12 }}>{linea2}</div>}
        <div style={{ display: 'flex', position: 'absolute', bottom: 0, left: 0, right: 0, height: 14, background: '#f5a623' }} />
      </div>
    ),
    { ...size }
  )
}
