import Image from 'next/image'
import type { Equipo } from '@/lib/types'

function iniciales(nombre: string) {
  return nombre.replace(/[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9 ]/g, '').split(' ').filter(Boolean).slice(0, 2).map(p => p[0]).join('').toUpperCase() || '?'
}

// Escudo del equipo (next/image, tamaño fijo: no mueve el layout). Sin escudo,
// círculo del color del equipo con las iniciales.
export function Escudo({ equipo, tamano = 28, prioridad }: { equipo?: Pick<Equipo, 'nombre' | 'logo' | 'colorPrimario'>; tamano?: number; prioridad?: boolean }) {
  const nombre = equipo?.nombre ?? '?'
  return (
    <span className="tv-escudo" style={{ width: tamano, height: tamano, background: equipo?.logo ? '#fff' : equipo?.colorPrimario || '#45697f', fontSize: Math.round(tamano * 0.36) }} aria-hidden="true">
      {equipo?.logo
        ? <Image src={equipo.logo} alt="" width={tamano} height={tamano} sizes={`${tamano}px`} priority={prioridad} />
        : iniciales(nombre)}
    </span>
  )
}
