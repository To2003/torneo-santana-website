'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

// Vuelve a pedir los datos de la página actual cada cierto intervalo, para que
// un resultado recién cargado aparezca solo sin apretar F5. Va al mismo ritmo
// que la caché de las páginas (60 s): refrescar más seguido no trae nada nuevo.
// Si la pestaña está en segundo plano no pide nada, y al volver refresca una vez.
export function AutoRefresh({ intervalMs = 60000 }: { intervalMs?: number }) {
  const router = useRouter()

  useEffect(() => {
    const id = setInterval(() => {
      if (document.visibilityState === 'visible') router.refresh()
    }, intervalMs)

    let ultimaVez = Date.now()
    const alVolver = () => {
      if (document.visibilityState === 'visible' && Date.now() - ultimaVez > intervalMs) router.refresh()
      ultimaVez = Date.now()
    }
    document.addEventListener('visibilitychange', alVolver)

    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', alVolver)
    }
  }, [router, intervalMs])

  return null
}
