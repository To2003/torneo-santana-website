// Traductor de errores de la base al castellano de todos los días.
// Es el único lugar donde se decide qué mensaje ve el usuario cuando algo falla.
// Nada de "duplicate key value violates unique constraint".

export interface ErrorDeBase {
  code?: string | null
  message?: string | null
  details?: string | null
  hint?: string | null
}

export interface ContextoError {
  // Para la regla de la lista de buena fe: un jugador no puede estar en dos
  // equipos de la misma zona. Devuelve el texto final, por ejemplo
  // "Ya está en Alter, que es de la misma zona".
  zonaRepetida?: () => string | undefined
  // Mensaje para un duplicado genérico ("Ya hay un equipo con ese nombre")
  duplicado?: string
  // Mensaje para "no se puede borrar porque se usa en otro lado"
  enUso?: string
}

export const MENSAJE_GENERICO = 'Algo salió mal al guardar. Probá de nuevo y, si sigue pasando, avisale a Toto.'

function texto(e: ErrorDeBase): string {
  return `${e.message ?? ''} ${e.details ?? ''} ${e.hint ?? ''}`.toLowerCase()
}

export function traducirError(error: unknown, contexto: ContextoError = {}): string {
  if (!error) return MENSAJE_GENERICO
  const e: ErrorDeBase = typeof error === 'string' ? { message: error } : (error as ErrorDeBase)
  const t = texto(e)
  const code = e.code ?? ''

  // Sin conexión
  if (/failed to fetch|fetch failed|networkerror|network request failed|econnrefused|etimedout/.test(t)) {
    return 'No hay conexión con la base. Revisá internet y probá de nuevo.'
  }

  // Sesión vencida o sin sesión
  if (code === 'PGRST301' || code === 'PGRST303' || /jwt expired|invalid jwt|auth session missing/.test(t)) {
    return 'Tu sesión venció. Volvé a entrar al panel.'
  }

  // Permisos (grant o política RLS)
  if (code === '42501' || /row-level security|permission denied|not allowed|unauthorized/.test(t)) {
    return 'No tenés permiso para hacer esto.'
  }

  // Clave repetida
  if (code === '23505' || /duplicate key/.test(t)) {
    // La regla de zonas: unique (torneo_id, zona, jugador_id) en plantel
    if (/zona/.test(t) && /jugador/.test(t)) {
      return contexto.zonaRepetida?.() ?? 'Ese jugador ya está en otro equipo de la misma zona.'
    }
    return contexto.duplicado ?? 'Eso ya está cargado. Revisá que no esté repetido.'
  }

  // Clave foránea
  if (code === '23503' || /foreign key/.test(t)) {
    if (/still referenced|is referenced|update or delete/.test(t)) {
      return contexto.enUso ?? 'No se puede borrar porque se usa en otro lado (partidos, planteles o pagos).'
    }
    return 'Falta un dato relacionado (equipo, torneo o jugador), o ya no existe.'
  }

  if (code === '23502' || /null value in column/.test(t)) return 'Falta completar un dato obligatorio.'
  if (code === '23514' || /check constraint/.test(t)) return 'Algún valor no es válido. Revisá lo que cargaste.'
  if (code === '22P02' || code === '22007' || code === '22008' || /invalid input syntax|invalid input value/.test(t)) {
    return 'Hay un dato con un formato que no corresponde (un número, una fecha o una opción).'
  }
  if (code === '22003' || /out of range/.test(t)) return 'Hay un número demasiado grande.'

  // Errores de Storage (subida de archivos)
  if (/payload too large|exceeded the maximum allowed size|entity too large/.test(t)) return 'El archivo es muy pesado.'
  if (/mime type|invalid_mime_type|not supported/.test(t)) return 'Ese tipo de archivo no se acepta.'
  if (/bucket not found/.test(t)) return 'No se encontró dónde guardar el archivo. Avisale a Toto.'

  // Mensajes propios de las funciones de la base (raise exception): ya vienen
  // escritos para el usuario, se muestran tal cual
  if (code === 'P0001' && e.message) return e.message

  return MENSAJE_GENERICO
}
