'use client'

import { useActionState } from 'react'
import { iniciarSesion } from '../acciones-sesion'

export function FormularioLogin() {
  const [estado, accion, enviando] = useActionState(iniciarSesion, undefined)

  return (
    <form action={accion} className="pila">
      <label className="fld">
        Mail
        <input name="email" type="email" autoComplete="email" inputMode="email" required autoFocus defaultValue={estado?.email} key={estado?.email} />
      </label>
      <label className="fld">
        Contraseña
        <input name="password" type="password" autoComplete="current-password" required />
      </label>
      {estado?.error && <div className="warnbox" role="alert">{estado.error}</div>}
      <button type="submit" className="btn pri grande" style={{ width: '100%' }} disabled={enviando}>
        {enviando ? 'Entrando…' : 'Entrar'}
      </button>
    </form>
  )
}
