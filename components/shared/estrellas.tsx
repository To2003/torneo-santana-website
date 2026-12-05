// Una estrella por título (palmares, puesto 1). El globo con el torneo y el año
// aparece al pasar el mouse, al enfocarla con el teclado o al tocarla.
// dentroDeEnlace: si va adentro de un link (la tabla), no se puede enfocar sola
// (un elemento enfocable dentro de un link confunde al teclado y al lector de
// pantalla); el título igual se lee como parte del nombre del link.
export function Estrellas({ titulos, className = '', dentroDeEnlace = false }: { titulos?: string[]; className?: string; dentroDeEnlace?: boolean }) {
  if (!titulos?.length) return null
  return (
    <span className={`inline-flex items-center gap-0.5 align-middle ${className}`}>
      {titulos.map((t, i) => (
        <span key={i} tabIndex={dentroDeEnlace ? undefined : 0} role="img" aria-label={t} title={t}
          className="group relative inline-flex h-5 w-5 cursor-help items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-torneo-accent">
          <svg viewBox="0 0 20 20" className="h-4 w-4 fill-[#f5b92e] drop-shadow-[0_1px_0_rgba(0,0,0,0.25)]" aria-hidden="true">
            <path d="M10 1.8l2.5 5.2 5.7.8-4.1 4 1 5.7L10 14.8l-5.1 2.7 1-5.7-4.1-4 5.7-.8z" />
          </svg>
          <span role="tooltip"
            className="pointer-events-none absolute bottom-full left-1/2 z-30 mb-1.5 hidden -translate-x-1/2 whitespace-nowrap rounded-md bg-torneo-primary-dark px-2 py-1 text-[11px] font-semibold text-white shadow-lg group-hover:block group-focus:block">
            {t}
          </span>
        </span>
      ))}
    </span>
  )
}
