'use client'

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import type { PantallaTienda, PostAdmin, ProductoAdmin } from '@/lib/admin/datos'
import type { Resultado } from '@/lib/admin/servidor'
import { Encabezado } from '@/components/admin/shell'
import { Boton, Campo, Interruptor, Modal, Pill, Tarjeta, Vacio, pesos, useAvisos } from '@/components/admin/ui'
import { subirImagenPublica } from '@/components/admin/subir'
import { cambiarActivoProducto, guardarPost, guardarProducto, quitarPost, quitarProducto } from '@/app/admin/(panel)/tienda/acciones'

export function TiendaPantalla({ productos, posts, fuenteTienda, fuenteInstagram, soloLectura }: PantallaTienda & { soloLectura?: boolean }) {
  const router = useRouter()
  const { toast, confirmar } = useAvisos()
  const [, startTransition] = useTransition()
  const [producto, setProducto] = useState<ProductoAdmin | 'nuevo' | null>(null)
  const [post, setPost] = useState<PostAdmin | 'nuevo' | null>(null)

  function correr(accion: () => Promise<Resultado>, ok: string) {
    if (soloLectura) return toast('Vista previa: no se guarda nada')
    startTransition(async () => {
      const r = await accion()
      if (!r.ok) return toast(r.error, 'mal')
      toast(ok)
      router.refresh()
    })
  }

  const aviso = (fuente: string, que: string) => fuente === 'db'
    ? <div className="okbox" style={{ marginTop: 0, marginBottom: 12 }}>El sitio muestra {que} desde acá.</div>
    : <div className="infobox" style={{ marginTop: 0, marginBottom: 12 }}>Por ahora el sitio muestra {que} del Google Sheet. Cuando esto esté completo, Toto lo cambia en Ajustes → “De dónde salen”.</div>

  return (
    <>
      <Encabezado titulo="Tienda e Instagram" />
      <div className="wrap">
        <Tarjeta titulo="Productos" extra={<Boton chico variante="pri" onClick={() => setProducto('nuevo')}>Nuevo producto</Boton>}>
          {aviso(fuenteTienda, 'la tienda')}
          {productos.length === 0 ? <Vacio>Todavía no hay productos.</Vacio> : (
            <div className="filas">
              {productos.map(p => (
                <div key={p.id} className="fila">
                  <span className="principal">
                    <span className="crest lg" style={{ background: 'var(--surface-2)', borderRadius: 8 }}>
                      {/* eslint-disable-next-line @next/next/no-img-element -- miniatura en el panel */}
                      {p.imagen ? <img src={p.imagen} alt="" /> : null}
                    </span>
                    <span style={{ minWidth: 0 }}>
                      <b>{p.nombre}</b>
                      <span className="detalle">{[p.tipo, p.talles && p.talles !== '-' ? `talles ${p.talles}` : null, p.imagen ? null : 'sin imagen'].filter(Boolean).join(' · ')}</span>
                    </span>
                  </span>
                  <span className="monto">{pesos(p.precio)}</span>
                  <Pill tipo={p.activo ? 'on' : 'off'}>{p.activo ? 'A LA VENTA' : 'OCULTO'}</Pill>
                  <div className="acciones">
                    <Boton chico onClick={() => correr(() => cambiarActivoProducto(p.id, !p.activo), p.activo ? 'Producto oculto' : 'Producto a la venta')}>{p.activo ? 'Ocultar' : 'Mostrar'}</Boton>
                    <Boton chico onClick={() => setProducto(p)}>Editar</Boton>
                    <Boton chico variante="danger" onClick={async () => { if (await confirmar({ titulo: 'Quitar producto', mensaje: `¿Quitar ${p.nombre}? Si solo querés que no se vea, ocultalo.`, confirmar: 'Quitar', peligro: true })) correr(() => quitarProducto(p.id), 'Producto quitado') }}>Quitar</Boton>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Tarjeta>

        <Tarjeta titulo="Instagram" extra={<Boton chico variante="pri" onClick={() => setPost('nuevo')}>Nuevo posteo</Boton>}>
          {aviso(fuenteInstagram, 'el carrusel de Instagram')}
          {posts.length === 0 ? <Vacio>Todavía no hay posteos.</Vacio> : (
            <div className="grid">
              {posts.map(p => (
                <div key={p.id} className="tcard" style={{ alignItems: 'flex-start' }}>
                  <span className="crest lg" style={{ borderRadius: 8, background: 'var(--surface-2)' }}>
                    {/* eslint-disable-next-line @next/next/no-img-element -- miniatura en el panel */}
                    {p.imagen ? <img src={p.imagen} alt="" /> : null}
                  </span>
                  <span className="meta">
                    <span className="nm">{p.texto || 'Sin texto'}</span>
                    <span className="sm">{p.activo ? 'Visible' : 'Oculto'} · orden {p.orden ?? 0}</span>
                  </span>
                  <div className="acciones" style={{ flexDirection: 'column' }}>
                    <Boton chico onClick={() => setPost(p)}>Editar</Boton>
                    <Boton chico variante="danger" onClick={async () => { if (await confirmar({ titulo: 'Quitar posteo', mensaje: '¿Quitar este posteo del carrusel?', confirmar: 'Quitar', peligro: true })) correr(() => quitarPost(p.id), 'Posteo quitado') }}>Quitar</Boton>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Tarjeta>
      </div>
      {producto && <FormProducto producto={producto === 'nuevo' ? null : producto} soloLectura={soloLectura} onCerrar={() => setProducto(null)} />}
      {post && <FormPost post={post === 'nuevo' ? null : post} soloLectura={soloLectura} onCerrar={() => setPost(null)} />}
    </>
  )
}

function FormProducto({ producto, soloLectura, onCerrar }: { producto: ProductoAdmin | null; soloLectura?: boolean; onCerrar: () => void }) {
  const router = useRouter()
  const { toast } = useAvisos()
  const [pendiente, startTransition] = useTransition()
  const [d, setD] = useState({
    nombre: producto?.nombre ?? '', tipo: producto?.tipo ?? '', precio: producto?.precio?.toString() ?? '', descripcion: producto?.descripcion ?? '',
    talles: producto?.talles ?? '', colores: producto?.colores ?? '', activo: producto?.activo ?? false, orden: producto?.orden ?? 0,
  })
  const [archivo, setArchivo] = useState<File | null>(null)
  const [vista, setVista] = useState(producto?.imagen ?? null)

  function guardar() {
    if (soloLectura) return toast('Vista previa: no se guarda nada')
    startTransition(async () => {
      let imagen_url: string | undefined
      if (archivo) {
        const s = await subirImagenPublica('productos', archivo, d.nombre || 'producto', 1600)
        if (!s.ok) return toast(s.error, 'mal')
        imagen_url = s.path
      }
      const r = await guardarProducto(producto?.id ?? null, { ...d, precio: Number(d.precio.replace(/\./g, '').replace(',', '.')), imagen_url })
      if (!r.ok) return toast(r.error, 'mal')
      toast('Producto guardado')
      router.refresh()
      onCerrar()
    })
  }

  return (
    <Modal abierto titulo={producto ? `Editar ${producto.nombre}` : 'Nuevo producto'} onCerrar={onCerrar}
      pie={<><Boton onClick={onCerrar}>Cancelar</Boton><Boton variante="pri" onClick={guardar} cargando={pendiente}>Guardar</Boton></>}>
      <div className="pila">
        <div className="row">
          <Campo etiqueta="Nombre" style={{ flex: '2 1 200px' }}><input value={d.nombre} onChange={e => setD({ ...d, nombre: e.target.value })} /></Campo>
          <Campo etiqueta="Tipo"><input value={d.tipo} onChange={e => setD({ ...d, tipo: e.target.value })} placeholder="Pelota, remera…" /></Campo>
        </div>
        <div className="row">
          <Campo etiqueta="Precio"><input inputMode="decimal" value={d.precio} onChange={e => setD({ ...d, precio: e.target.value })} /></Campo>
          <Campo etiqueta="Orden" style={{ flex: '0 1 100px' }}><input type="number" inputMode="numeric" value={d.orden} onChange={e => setD({ ...d, orden: Number(e.target.value) || 0 })} /></Campo>
        </div>
        <Campo etiqueta="Descripción"><textarea rows={2} value={d.descripcion} onChange={e => setD({ ...d, descripcion: e.target.value })} /></Campo>
        <div className="row">
          <Campo etiqueta="Talles" ayuda="Separados por coma: S, M, L"><input value={d.talles} onChange={e => setD({ ...d, talles: e.target.value })} /></Campo>
          <Campo etiqueta="Colores" ayuda="Separados por coma"><input value={d.colores} onChange={e => setD({ ...d, colores: e.target.value })} /></Campo>
        </div>
        <div className="row" style={{ alignItems: 'center' }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- vista previa local */}
          {vista && <img src={vista} alt="" style={{ width: 64, height: 64, objectFit: 'cover', borderRadius: 8, flex: '0 0 64px' }} />}
          <Campo etiqueta="Imagen"><input type="file" accept="image/jpeg,image/png,image/webp" onChange={e => { const f = e.target.files?.[0] ?? null; setArchivo(f); if (f) setVista(URL.createObjectURL(f)) }} /></Campo>
        </div>
        <span className="tog"><Interruptor activo={d.activo} etiqueta="A la venta" onCambio={v => setD({ ...d, activo: v })} /> A la venta (se ve en la tienda)</span>
      </div>
    </Modal>
  )
}

function FormPost({ post, soloLectura, onCerrar }: { post: PostAdmin | null; soloLectura?: boolean; onCerrar: () => void }) {
  const router = useRouter()
  const { toast } = useAvisos()
  const [pendiente, startTransition] = useTransition()
  const [d, setD] = useState({ link: post?.link ?? '', texto: post?.texto ?? '', activo: post?.activo ?? true, orden: post?.orden ?? 0 })
  const [archivo, setArchivo] = useState<File | null>(null)
  const [vista, setVista] = useState(post?.imagen ?? null)

  function guardar() {
    if (soloLectura) return toast('Vista previa: no se guarda nada')
    startTransition(async () => {
      let imagen_url: string | undefined
      if (archivo) {
        const s = await subirImagenPublica('instagram', archivo, 'posteo', 1600)
        if (!s.ok) return toast(s.error, 'mal')
        imagen_url = s.path
      }
      const r = await guardarPost(post?.id ?? null, { ...d, imagen_url })
      if (!r.ok) return toast(r.error, 'mal')
      toast('Posteo guardado')
      router.refresh()
      onCerrar()
    })
  }

  return (
    <Modal abierto titulo={post ? 'Editar posteo' : 'Nuevo posteo'} onCerrar={onCerrar}
      pie={<><Boton onClick={onCerrar}>Cancelar</Boton><Boton variante="pri" onClick={guardar} cargando={pendiente}>Guardar</Boton></>}>
      <div className="pila">
        <div className="row" style={{ alignItems: 'center' }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- vista previa local */}
          {vista && <img src={vista} alt="" style={{ width: 80, height: 80, objectFit: 'cover', borderRadius: 8, flex: '0 0 80px' }} />}
          <Campo etiqueta="Imagen"><input type="file" accept="image/jpeg,image/png,image/webp" onChange={e => { const f = e.target.files?.[0] ?? null; setArchivo(f); if (f) setVista(URL.createObjectURL(f)) }} /></Campo>
        </div>
        <Campo etiqueta="Link al posteo"><input type="url" inputMode="url" value={d.link} onChange={e => setD({ ...d, link: e.target.value })} placeholder="https://www.instagram.com/p/…" /></Campo>
        <Campo etiqueta="Texto (opcional)"><input value={d.texto} onChange={e => setD({ ...d, texto: e.target.value })} /></Campo>
        <div className="row" style={{ alignItems: 'center' }}>
          <Campo etiqueta="Orden" style={{ flex: '0 1 100px' }}><input type="number" inputMode="numeric" value={d.orden} onChange={e => setD({ ...d, orden: Number(e.target.value) || 0 })} /></Campo>
          <span className="tog"><Interruptor activo={d.activo} etiqueta="Visible" onCambio={v => setD({ ...d, activo: v })} /> Visible</span>
        </div>
      </div>
    </Modal>
  )
}
