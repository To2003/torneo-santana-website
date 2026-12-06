// Textos del sitio (T7): config.sitio en la base, editable desde el panel
// (Ajustes → Textos del sitio). Si una clave falta o está vacía, se usa el
// texto que el sitio tenía fijo en el código: nunca queda un hueco.

export interface TextosSitio {
  temporada: string
  titulo: string
  descripcion: string
  fecha_inicio: string | null // "2026-08-15"
  fecha_fin_texto: string
  direccion: string
  maps_url: string | null
  reglamento_url: string | null
  reglas: string[]
}

// Los textos que estaban en lib/mock-data.ts y components/home/info-torneo.tsx
export const LINK_MAPS_ANTERIOR = 'https://maps.google.com/?q=Maestro+Santana+310,+B1642+BQH,+Provincia+de+Buenos+Aires'
export const REGLAMENTO_ANTERIOR = 'https://drive.google.com/file/d/1j0BUsglzerLMTjRl06n-1X99x0O7GRvX/view?usp=drive_link'

export const TEXTOS_RESPALDO: TextosSitio = {
  temporada: 'Temporada 2026',
  titulo: 'Bienvenidos al Torneo Santana',
  descripcion: 'El torneo de voley mixto mas emocionante de la zona. Competencia amateur abierta a todos los equipos que quieran participar. ¡Veni a disfrutar del mejor voley!',
  fecha_inicio: '2026-08-15',
  fecha_fin_texto: 'Diciembre a confirmar',
  direccion: 'Maestro Santana 335, B1642 BQH, Provincia de Buenos Aires',
  maps_url: LINK_MAPS_ANTERIOR,
  reglamento_url: REGLAMENTO_ANTERIOR,
  reglas: [
    'Torneo de voley MIXTO: minimo 3 mujeres en cancha en todo momento',
    'Partidos al mejor de 3 sets',
    'Sets a 25 puntos (3er set a 15 puntos)',
    '2 puntos de diferencia para ganar el set',
    'Se otorgan 4 puntos por victoria',
  ],
}

const texto = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : null)
const esUrl = (v: unknown) => (typeof v === 'string' && /^https?:\/\/\S+$/i.test(v.trim()) ? v.trim() : null)
const esFecha = (v: unknown) => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v.trim()) ? v.trim() : null)

export function normalizarTextosSitio(valor: unknown): TextosSitio {
  const o = valor && typeof valor === 'object' && !Array.isArray(valor) ? (valor as Record<string, unknown>) : {}
  const reglas = Array.isArray(o.reglas) ? o.reglas.map(texto).filter((x): x is string => !!x) : []
  const r = TEXTOS_RESPALDO
  return {
    temporada: texto(o.temporada) ?? r.temporada,
    titulo: texto(o.titulo) ?? r.titulo,
    descripcion: texto(o.descripcion) ?? r.descripcion,
    fecha_inicio: esFecha(o.fecha_inicio) ?? (o.fecha_inicio === null ? null : r.fecha_inicio),
    fecha_fin_texto: texto(o.fecha_fin_texto) ?? r.fecha_fin_texto,
    direccion: texto(o.direccion) ?? r.direccion,
    // maps_url y reglamento_url vacíos: el mapa se busca por dirección y el link al reglamento, el de siempre
    maps_url: esUrl(o.maps_url),
    reglamento_url: esUrl(o.reglamento_url) ?? r.reglamento_url,
    reglas: reglas.length ? reglas : r.reglas,
  }
}

// El mapa embebido se arma con la dirección
export function mapaEmbebido(direccion: string): string {
  return `https://www.google.com/maps?q=${encodeURIComponent(direccion)}&output=embed`
}

// "Abrir en Maps": el link cargado o, si no hay, la búsqueda por dirección
export function linkMaps(t: Pick<TextosSitio, 'maps_url' | 'direccion'>): string {
  return t.maps_url || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(t.direccion)}`
}

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']

// "2026-08-15" → "15 de agosto de 2026"
export function fechaLarga(iso: string | null): string | null {
  if (!iso) return null
  const [a, m, d] = iso.split('-').map(Number)
  if (!a || !m || !d) return null
  return `${d} de ${MESES[m - 1]} de ${a}`
}

// Validación del panel antes de guardar (devuelve el error o null)
export function validarTextosSitio(t: TextosSitio): string | null {
  if (!t.temporada.trim()) return 'Falta la temporada (por ejemplo "Temporada 2027").'
  if (!t.titulo.trim()) return 'Falta el título.'
  if (!t.direccion.trim()) return 'Falta la dirección.'
  if (t.fecha_inicio && !esFecha(t.fecha_inicio)) return 'La fecha de inicio no es válida.'
  if (t.maps_url && !esUrl(t.maps_url)) return 'El link de Google Maps tiene que empezar con https://'
  if (t.reglamento_url && !esUrl(t.reglamento_url)) return 'El link al reglamento tiene que empezar con https://'
  if (t.reglas.filter(r => r.trim()).length === 0) return 'Cargá al menos una regla.'
  if (t.descripcion.length > 600) return 'La descripción es muy larga (máximo 600 letras).'
  return null
}
