// Validación del marcador de un partido de vóley, en sets.
//
// Fase regular: al mejor de 3 → 2-0, 2-1, 1-2 o 0-2.
// Playoff: al mejor de 3 o al mejor de 5 (las finales de 2026 terminaron 3-0)
// → además 3-0, 3-1, 3-2 y sus inversos.

export type Fase = 'regular' | 'playoff' | string

export interface Marcador {
  local: number | null
  visitante: number | null
}

export type Validacion =
  | { estado: 'vacio' } // nada cargado: se puede guardar como "sin resultado"
  | { estado: 'incompleto' } // falta uno de los dos
  | { estado: 'valido' }
  | { estado: 'invalido'; motivo: string }

const AL_MEJOR_DE_3 = new Set(['2-0', '2-1', '1-2', '0-2'])
const AL_MEJOR_DE_5 = new Set(['3-0', '3-1', '3-2', '2-3', '1-3', '0-3'])

export function validarMarcador({ local, visitante }: Marcador, fase: Fase = 'regular'): Validacion {
  if (local === null && visitante === null) return { estado: 'vacio' }
  if (local === null || visitante === null) return { estado: 'incompleto' }
  if (!Number.isInteger(local) || !Number.isInteger(visitante) || local < 0 || visitante < 0) {
    return { estado: 'invalido', motivo: 'Los sets tienen que ser números enteros.' }
  }
  if (local === visitante) return { estado: 'invalido', motivo: 'No puede haber empate: alguno tiene que ganar.' }

  const clave = `${local}-${visitante}`
  if (AL_MEJOR_DE_3.has(clave)) return { estado: 'valido' }
  if (fase === 'playoff' && AL_MEJOR_DE_5.has(clave)) return { estado: 'valido' }

  return {
    estado: 'invalido',
    motivo: fase === 'playoff'
      ? 'Ese marcador no es posible: al mejor de 3 (2-0, 2-1) o de 5 (3-0, 3-1, 3-2).'
      : 'Ese marcador no es posible al mejor de 3: tiene que ser 2-0, 2-1, 1-2 o 0-2.',
  }
}

// Opciones de sets para los desplegables según la fase
export function opcionesDeSets(fase: Fase): number[] {
  return fase === 'playoff' ? [0, 1, 2, 3] : [0, 1, 2]
}
