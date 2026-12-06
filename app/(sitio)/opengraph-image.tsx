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

  // Estilo "Transmisión": noche, franja diagonal naranja + amarilla a la
  // derecha (sin texto encima), letras grandes inclinadas y la cinta amarilla
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', position: 'relative', background: 'linear-gradient(180deg, #17224a 0%, #0d2340 100%)', color: '#eef2ff' }}>
        <div style={{ display: 'flex', position: 'absolute', top: -40, bottom: -40, right: 150, width: 120, background: '#e8752a', transform: 'skewX(-24deg)' }} />
        <div style={{ display: 'flex', position: 'absolute', top: -40, bottom: -40, right: 112, width: 26, background: '#f5a623', transform: 'skewX(-24deg)' }} />
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '56px 72px', width: 840 }}>
          {grupo && <div style={{ display: 'flex', fontSize: 30, color: '#9aa6cc', fontWeight: 700 }}>{grupo}</div>}
          <div style={{ display: 'flex', flexDirection: 'column', fontSize: 120, fontWeight: 900, lineHeight: 0.92, marginTop: 10, transform: 'skewX(-8deg)', letterSpacing: -2 }}>
            <span>TORNEO</span>
            <span style={{ color: '#f5a623' }}>SANTANA</span>
          </div>
          <div style={{ display: 'flex', fontSize: 40, fontWeight: 800, marginTop: 30 }}>{linea1}</div>
          {linea2 && <div style={{ display: 'flex', fontSize: 28, color: '#9aa6cc', marginTop: 10 }}>{linea2}</div>}
        </div>
        <div style={{ display: 'flex', position: 'absolute', bottom: 0, left: 0, right: 0, height: 18, background: '#f5a623' }} />
      </div>
    ),
    { ...size }
  )
}
