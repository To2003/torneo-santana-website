import { MapPin, Calendar, Trophy } from 'lucide-react'
import { fechaLarga, type TextosSitio } from '@/lib/sitio'

// Textos de config.sitio (Ajustes → Textos del sitio)
export function Hero({ textos }: { textos: TextosSitio }) {
  const inicio = fechaLarga(textos.fecha_inicio)
  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-torneo-navy via-torneo-primary to-torneo-primary-dark py-12 md:py-16">
      {/* Volleyball net pattern */}
      <div 
        className="absolute inset-0 opacity-5"
        style={{
          backgroundImage: `
            linear-gradient(90deg, transparent 49%, rgba(255,255,255,0.5) 49%, rgba(255,255,255,0.5) 51%, transparent 51%),
            linear-gradient(0deg, transparent 49%, rgba(255,255,255,0.5) 49%, rgba(255,255,255,0.5) 51%, transparent 51%)
          `,
          backgroundSize: '30px 30px'
        }}
      />
      
      {/* Decorative volleyball */}
      <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-torneo-accent/10 blur-3xl" />
      <div className="absolute -bottom-10 -left-10 h-48 w-48 rounded-full bg-torneo-accent/10 blur-3xl" />
      
      <div className="relative mx-auto max-w-7xl px-4">
        <div className="text-center">
          {/* Badge */}
          <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-torneo-accent/20 px-4 py-2">
            <Trophy className="h-4 w-4 text-torneo-accent" />
            <span className="text-sm font-semibold text-torneo-accent">{textos.temporada}</span>
          </div>
          
          {/* Title */}
          <h1 className="mb-4 text-4xl font-black uppercase tracking-tight text-white md:text-5xl lg:text-6xl">
            <span className="text-balance">{textos.titulo}</span>
          </h1>
          
          {/* Description */}
          <p className="mx-auto mb-8 max-w-2xl text-lg text-white/80 text-pretty">
            {textos.descripcion}
          </p>
          
          {/* Info badges */}
          <div className="flex flex-wrap items-center justify-center gap-4 text-sm text-white/70">
            {(inicio || textos.fecha_fin_texto) && (
              <div className="flex items-center gap-2 rounded-lg bg-white/10 px-4 py-2">
                <Calendar className="h-4 w-4 text-torneo-accent" />
                <span>{[inicio, textos.fecha_fin_texto].filter(Boolean).join(' - ')}</span>
              </div>
            )}
            <div className="flex items-center gap-2 rounded-lg bg-white/10 px-4 py-2">
              <MapPin className="h-4 w-4 text-torneo-accent" />
              <span>{textos.direccion}</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
