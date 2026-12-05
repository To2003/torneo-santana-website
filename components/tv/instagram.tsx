import type { InstagramPost } from '@/lib/types'

// Últimas fotos de Instagram: fila que se desliza (sin librerías)
export function InstagramTV({ posts }: { posts: InstagramPost[] }) {
  if (posts.length === 0) return null
  return (
    <section className="tv-wrap tv-sec" aria-label="Instagram">
      <h2 className="tv-h2">En Instagram</h2>
      <div className="tv-insta">
        {posts.map(p => (
          <a key={p.id} href={p.link} target="_blank" rel="noopener noreferrer" aria-label={p.texto ? `En Instagram: ${p.texto}` : 'Ver la publicación en Instagram'}>
            {/* eslint-disable-next-line @next/next/no-img-element -- imágenes del Sheet o de Storage, de dominios variables */}
            <img src={p.imagen} alt="" loading="lazy" referrerPolicy="no-referrer" />
          </a>
        ))}
      </div>
    </section>
  )
}
