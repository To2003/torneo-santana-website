'use client'

// Si una pantalla del panel no puede leer sus datos (por ejemplo, una política
// RLS que no deja), se muestra esto en vez de una pantalla rota.
export default function ErrorPanel({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="wrap">
      <div className="card">
        <header><h2>No se pudo cargar esta pantalla</h2></header>
        <div className="body">
          <p className="hint">Puede ser un problema de conexión o de permisos. Probá de nuevo; si sigue pasando, avisale a Toto qué pantalla era.</p>
          <button type="button" className="btn pri" onClick={reset}>Probar de nuevo</button>
        </div>
      </div>
    </div>
  )
}
