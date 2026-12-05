import { linkMaps, mapaEmbebido, type TextosSitio } from '@/lib/sitio'

// Reglas y ubicación (config.sitio), sobre el fondo oscuro. El mapa conserva
// sus colores, dentro de un marco oscuro.
export function ReglasYUbicacion({ textos }: { textos: TextosSitio }) {
  return (
    <section className="tv-wrap tv-sec tv-cols" aria-label="Reglas y ubicación">
      <div>
        <h2 className="tv-h2">Reglas</h2>
        <div className="tv-panel">
          <ol className="tv-reglas">
            {textos.reglas.map((r, i) => <li key={i}><span aria-hidden="true">{i + 1}</span>{r}</li>)}
          </ol>
          {textos.reglamento_url && (
            <p style={{ margin: '14px 0 0' }}><a className="tv-enlace" href={textos.reglamento_url} target="_blank" rel="noopener noreferrer">Ver el reglamento completo</a></p>
          )}
        </div>
      </div>
      <div>
        <h2 className="tv-h2">Dónde se juega</h2>
        <div className="tv-panel">
          <p style={{ margin: 0, fontWeight: 600 }}>{textos.direccion}</p>
          <div className="tv-mapa">
            <iframe src={mapaEmbebido(textos.direccion)} title={`Mapa: ${textos.direccion}`} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
          </div>
          <p style={{ margin: '10px 0 0' }}><a className="tv-enlace" href={linkMaps(textos)} target="_blank" rel="noopener noreferrer">Abrir en Google Maps</a></p>
        </div>
      </div>
    </section>
  )
}
