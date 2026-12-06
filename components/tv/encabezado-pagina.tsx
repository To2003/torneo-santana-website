import type { ReactNode } from 'react'

// Encabezado de página (Tablas, Fixture, Equipos, Tienda): título enorme y la
// franja diagonal a la derecha, en su propia zona (nunca detrás del texto).
export function EncabezadoPagina({ titulo, bajada, children }: { titulo: ReactNode; bajada?: ReactNode; children?: ReactNode }) {
  return (
    <div className="tv-ph">
      <span className="tv-franja" aria-hidden="true" />
      <div className="tv-wrap">
        <div className="texto">
          <h1>{titulo}</h1>
          {bajada && <p>{bajada}</p>}
          {children}
        </div>
      </div>
    </div>
  )
}
