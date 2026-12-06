import { FormularioLogin } from './formulario'

export const metadata = { title: 'Entrar · Panel Torneo Santana' }

const MOTIVOS: Record<string, string> = {
  'sin-acceso': 'Entrá con un usuario que tenga acceso al panel.',
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ motivo?: string }> }) {
  const { motivo } = await searchParams
  return (
    <main className="login">
      <div className="caja">
        <div className="brand" style={{ marginBottom: 18 }}><b>TORNEO</b><i>SANTANA</i></div>
        <h1 style={{ fontFamily: 'var(--f-head)', fontSize: 24, margin: '0 0 4px' }}>Panel de organización</h1>
        <p className="hint">Entrá con el mail y la contraseña que te dio Toto.</p>
        {motivo && MOTIVOS[motivo] && <div className="infobox" style={{ marginTop: 0, marginBottom: 12 }}>{MOTIVOS[motivo]}</div>}
        <FormularioLogin />
      </div>
    </main>
  )
}
