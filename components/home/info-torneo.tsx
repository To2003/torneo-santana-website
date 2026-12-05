import { CheckCircle, MapPin, ExternalLink, FileText } from 'lucide-react'
import { linkMaps, mapaEmbebido, type TextosSitio } from '@/lib/sitio'

// Reglas y ubicación: config.sitio (Ajustes → Textos del sitio)
export function InfoTorneo({ textos }: { textos: TextosSitio }) {

  return (
    <section className="py-12">
      <div className="mx-auto max-w-7xl px-4">
        <div className="grid gap-8 lg:grid-cols-2">
          {/* Reglas */}
          <div className="flex flex-col rounded-xl border border-border bg-card p-6 shadow-lg">
            <h3 className="mb-4 flex items-center gap-2 text-xl font-bold text-torneo-primary">
              <CheckCircle className="h-6 w-6" />
              Reglas del Torneo
            </h3>
            <ul className="space-y-3">
              {textos.reglas.map((regla, index) => (
                <li key={index} className="flex items-start gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-torneo-accent text-sm font-bold text-black">
                    {index + 1}
                  </span>
                  <span className="text-foreground/80">{regla}</span>
                </li>
              ))}
            </ul>

            {textos.reglamento_url && <div className="mt-4 pt-4 border-t border-slate-100">
              <a
                href={textos.reglamento_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-sm font-bold text-[#1f4e78] hover:text-[#1f4e78]/80 hover:underline transition-colors bg-slate-50 px-4 py-2.5 rounded-lg border border-slate-200/60 shadow-sm"
              >
                <FileText className="h-4 w-4" />
                Ver reglamento completo
              </a>
            </div>}
          </div>

          {/* Ubicación */}
          <div className="rounded-xl border border-border bg-card p-6 shadow-lg flex flex-col justify-between">
            <div>
              <h3 className="mb-4 flex items-center gap-2 text-xl font-bold text-torneo-primary">
                <MapPin className="h-6 w-6" />
                Ubicación
              </h3>
              {/* Prioriza la dirección exacta que pasaste */}
              <p className="mb-4 text-foreground/80 font-semibold text-sm">
                {textos.direccion}
              </p>

              {/* Mapa Interactivo apuntando a Maestro Santana 335 */}
              <div className="overflow-hidden rounded-lg border border-border shadow-inner bg-slate-100 relative group">
                <iframe
                  src={mapaEmbebido(textos.direccion)}
                  title={`Mapa: ${textos.direccion}`}
                  width="100%"
                  height="220"
                  style={{ border: 0 }}
                  allowFullScreen={true}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  className="w-full grayscale-[10%] transition-all group-hover:grayscale-0"
                />
              </div>
            </div>

            <div className="mt-4 pt-2 border-t border-slate-100 flex items-center">
              <a
                href={linkMaps(textos)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-sm font-bold text-[#1f4e78] hover:text-[#1f4e78]/80 hover:underline transition-colors bg-slate-50 px-4 py-2.5 rounded-lg border border-slate-200/60 shadow-sm"
              >
                <ExternalLink className="h-4 w-4" />
                Abrir ubicación en Google Maps
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}