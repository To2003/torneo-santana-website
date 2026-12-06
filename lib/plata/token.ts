// Forma válida de un token de equipo (lo que va en /equipo/[token]). Se chequea
// antes de preguntarle a la base, para no consultar con cualquier cosa.
export function tokenConFormatoValido(token: string): boolean {
  return /^[A-Za-z0-9_-]{8,200}$/.test(token)
}
