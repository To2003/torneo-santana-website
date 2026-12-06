# Pedidos de SQL (los corre Toto en Supabase)

## 1. Comprobantes de gastos: el panel no puede subirlos · **pendiente**

**Qué pasa.** En Pagos y gastos → Gastos, el panel sube el comprobante del
gasto al bucket privado `comprobantes`, en la carpeta `gastos/`. Las políticas
de Storage de `12-etapa2.sql` solo dejan:
- al capitán **subir** a la carpeta de su token (`ts capitan sube comprobante`);
- al admin **ver** y **borrar** (`ts admin ve comprobantes`, `ts admin borra comprobantes`).

No hay ninguna que deje al admin **subir**, así que la subida falla. El panel
avisa y deja cargar el gasto sin archivo; nada se rompe.

**SQL propuesto** (idempotente; solo la carpeta `gastos/`, solo admin pleno):

```sql
drop policy if exists "ts admin sube comprobantes de gastos" on storage.objects;
create policy "ts admin sube comprobantes de gastos" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'comprobantes'
              and (storage.foldername(name))[1] = 'gastos'
              and es_admin_pleno());
```

No hay que cambiar código: apenas exista la política, la subida anda.
