// Para buscar sin que importen mayúsculas ni acentos ("Martinez" encuentra a
// "Martínez", "pinguinos" a "Pingüinos")
export function normalizar(texto: string | null | undefined): string {
  return (texto ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()
}

export function coincide(busqueda: string, ...campos: (string | null | undefined)[]): boolean {
  const q = normalizar(busqueda)
  if (!q) return true
  return campos.some(c => normalizar(c).includes(q))
}
