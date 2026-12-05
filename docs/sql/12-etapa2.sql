-- ============================================================
-- Torneo Santana · Etapa 2 (panel /admin, comprobantes, sponsors)
-- Correr DESPUÉS de 11-sancion-equipo.sql. Es idempotente: se puede
-- correr dos veces sin romper nada.
--
-- Qué hace:
--  1. Permisos de escritura para admins (grants) y cierre a anon de la plata.
--  2. Políticas más estrictas: solo el rol "admin" toca torneos, equipos,
--     config, etc. El rol "resultados" solo toca fechas y partidos.
--  3. Comprobantes de pago: el capitán sube una foto con su link privado,
--     el admin la aprueba y el pago se reparte solo entre sus deudas.
--  4. Sponsors: vista de los activos hoy + contador de clics.
--  5. Config nueva y un link privado para cada equipo.
--  6. Buckets de Storage (si el SQL Editor tiene permiso; si no, ver nota al final).
-- ============================================================

-- ---------- 1. permisos ----------
grant usage on schema public to anon, authenticated;
grant select on all tables in schema public to anon, authenticated;
grant insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;

-- ---------- 2. nuevas tablas ----------

-- Datos para pagar (alias, CBU, titular...). Privados: solo salen por la
-- función datos_pago_por_token, con el link del equipo.
create table if not exists config_privada (
  clave text primary key,
  valor jsonb not null
);
alter table config_privada enable row level security;
drop policy if exists "solo admin pleno" on config_privada;
create policy "solo admin pleno" on config_privada
  for all to authenticated using (es_admin_pleno()) with check (es_admin_pleno());

insert into config_privada (clave, valor) values
  ('datos_pago', jsonb_build_object(
     'alias', '', 'cbu', '', 'titular', '',
     'efectivo_donde', 'Maestro Santana 335, Tigre',
     'efectivo_cuando', 'Domingos desde las 13:30',
     'mercado_pago_link', '',
     'whatsapp', ''))
on conflict (clave) do nothing;

-- Comprobantes que suben los capitanes. Nada de esto es público.
create table if not exists comprobantes (
  id             bigint generated always as identity primary key,
  equipo_id      bigint not null references equipos(id) on delete cascade,
  monto          numeric(12,2) not null check (monto > 0),
  metodo         text not null default 'transferencia'
                 check (metodo in ('transferencia','mercado_pago','efectivo','otro')),
  fecha_pago     date not null default current_date,
  archivo_path   text not null,
  nota           text,
  estado         text not null default 'pendiente'
                 check (estado in ('pendiente','aprobado','rechazado')),
  motivo_rechazo text,
  creado_en      timestamptz not null default now(),
  revisado_en    timestamptz,
  revisado_por   uuid
);
create index if not exists comprobantes_estado_idx on comprobantes (estado, creado_en desc);
create index if not exists comprobantes_equipo_idx on comprobantes (equipo_id);
alter table comprobantes enable row level security;
drop policy if exists "solo admin pleno" on comprobantes;
create policy "solo admin pleno" on comprobantes
  for all to authenticated using (es_admin_pleno()) with check (es_admin_pleno());

-- Clics en sponsors: sin datos personales, solo "alguien tocó este".
create table if not exists sponsor_clicks (
  id         bigint generated always as identity primary key,
  sponsor_id bigint not null references sponsors(id) on delete cascade,
  lugar      text,
  creado_en  timestamptz not null default now()
);
create index if not exists sponsor_clicks_idx on sponsor_clicks (sponsor_id, creado_en);
alter table sponsor_clicks enable row level security;
drop policy if exists "solo admin pleno" on sponsor_clicks;
create policy "solo admin pleno" on sponsor_clicks
  for all to authenticated using (es_admin_pleno()) with check (es_admin_pleno());

-- La plata y lo privado: nada para anon (la clave pública del sitio).
revoke all on cargos, pagos, gastos, conceptos, inventario, equipo_tokens,
              comprobantes, config_privada, sponsor_clicks, admins from anon;
revoke all on v_cuenta_equipos from anon;

-- ---------- 3. políticas de escritura ----------
-- Antes, "escribe admin" dejaba al rol "resultados" tocar todo. Ahora:
--   partidos y fechas  → cualquier admin (incluye "resultados")
--   el resto           → solo rol "admin"
do $$
declare t text;
begin
  foreach t in array array[
    'equipos','jugadores','torneos','inscripciones','plantel','sanciones',
    'palmares','sponsors','productos','instagram','config'
  ] loop
    execute format('drop policy if exists "escribe admin" on %I', t);
    execute format('drop policy if exists "escribe admin pleno" on %I', t);
    execute format($f$create policy "escribe admin pleno" on %I for all to authenticated
                      using (es_admin_pleno()) with check (es_admin_pleno())$f$, t);
  end loop;
  foreach t in array array['fechas','partidos'] loop
    execute format('drop policy if exists "escribe admin" on %I', t);
    execute format($f$create policy "escribe admin" on %I for all to authenticated
                      using (es_admin()) with check (es_admin())$f$, t);
  end loop;
end $$;
drop policy if exists "resultados carga partidos" on partidos;  -- ya cubierta arriba

-- ---------- 4. funciones del link privado del capitán ----------
-- Todas validan el token y solo devuelven datos de ESE equipo.

create or replace function _equipo_de_token(p_token text) returns bigint
language sql stable security definer set search_path = public as
$$ select equipo_id from equipo_tokens where token = p_token $$;
revoke all on function _equipo_de_token(text) from public, anon, authenticated;

create or replace function token_valido(p_token text) returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from equipo_tokens where token = p_token) $$;
revoke all on function token_valido(text) from public;
grant execute on function token_valido(text) to anon, authenticated;

-- Cargos del equipo, con lo pagado de cada uno.
create or replace function cargos_por_token(p_token text)
returns table (cargo_id bigint, torneo text, concepto text, periodo text,
               monto numeric, vence_el date, pagado numeric, saldo numeric)
language sql stable security definer set search_path = public as
$$
  select c.id, t.nombre, co.nombre, c.periodo, c.monto, c.vence_el,
         coalesce(pg.p, 0), c.monto - coalesce(pg.p, 0)
  from cargos c
  join torneos t on t.id = c.torneo_id
  left join conceptos co on co.id = c.concepto_id
  left join lateral (select sum(monto) p from pagos where cargo_id = c.id) pg on true
  where c.equipo_id = _equipo_de_token(p_token) and not c.anulado
  order by c.vence_el nulls last, c.id
$$;
revoke all on function cargos_por_token(text) from public;
grant execute on function cargos_por_token(text) to anon, authenticated;

create or replace function pagos_por_token(p_token text)
returns table (fecha date, metodo text, monto numeric, periodo text)
language sql stable security definer set search_path = public as
$$
  select pg.fecha, pg.metodo, pg.monto, c.periodo
  from pagos pg join cargos c on c.id = pg.cargo_id
  where c.equipo_id = _equipo_de_token(p_token) and not c.anulado
  order by pg.fecha desc, pg.id desc
$$;
revoke all on function pagos_por_token(text) from public;
grant execute on function pagos_por_token(text) to anon, authenticated;

create or replace function datos_pago_por_token(p_token text) returns jsonb
language sql stable security definer set search_path = public as
$$
  select valor from config_privada
  where clave = 'datos_pago' and _equipo_de_token(p_token) is not null
$$;
revoke all on function datos_pago_por_token(text) from public;
grant execute on function datos_pago_por_token(text) to anon, authenticated;

create or replace function comprobantes_por_token(p_token text)
returns table (id bigint, monto numeric, metodo text, fecha_pago date,
               estado text, motivo_rechazo text, creado_en timestamptz)
language sql stable security definer set search_path = public as
$$
  select c.id, c.monto, c.metodo, c.fecha_pago, c.estado, c.motivo_rechazo, c.creado_en
  from comprobantes c
  where c.equipo_id = _equipo_de_token(p_token)
  order by c.creado_en desc
  limit 30
$$;
revoke all on function comprobantes_por_token(text) from public;
grant execute on function comprobantes_por_token(text) to anon, authenticated;

-- El capitán sube la foto a Storage (bucket "comprobantes", carpeta = su token)
-- y después llama a esto para dejar el aviso. Máximo 5 pendientes por equipo,
-- para que nadie llene la bandeja.
create or replace function registrar_comprobante(
  p_token text, p_monto numeric, p_metodo text, p_fecha date,
  p_archivo text, p_nota text default null)
returns bigint
language plpgsql security definer set search_path = public as $$
declare v_eq bigint; v_id bigint; v_saldo numeric;
begin
  v_eq := _equipo_de_token(p_token);
  if v_eq is null then raise exception 'link inválido'; end if;
  if p_monto is null or p_monto <= 0 or p_monto > 10000000 then
    raise exception 'monto inválido'; end if;
  if p_metodo not in ('transferencia','mercado_pago','efectivo','otro') then
    raise exception 'método inválido'; end if;
  if p_archivo is null or left(p_archivo, length(p_token) + 1) <> p_token || '/' then
    raise exception 'archivo inválido'; end if;
  if (select count(*) from comprobantes where equipo_id = v_eq and estado = 'pendiente') >= 5 then
    raise exception 'ya hay 5 comprobantes esperando revisión'; end if;
  select coalesce(sum(c.monto - coalesce(pg.p, 0)), 0) into v_saldo
    from cargos c
    left join lateral (select sum(monto) p from pagos where cargo_id = c.id) pg on true
    where c.equipo_id = v_eq and not c.anulado;
  if v_saldo <= 0 then raise exception 'el equipo no tiene deuda'; end if;
  insert into comprobantes (equipo_id, monto, metodo, fecha_pago, archivo_path, nota)
  values (v_eq, p_monto, p_metodo, coalesce(p_fecha, current_date), p_archivo,
          nullif(left(p_nota, 300), ''))
  returning id into v_id;
  return v_id;
end $$;
revoke all on function registrar_comprobante(text, numeric, text, date, text, text) from public;
grant execute on function registrar_comprobante(text, numeric, text, date, text, text)
  to anon, authenticated;

-- ---------- 5. funciones del admin ----------

-- Reparte un monto entre las deudas del equipo, la más vieja primero.
-- Si se pasan cargo_ids, solo entre esos. Falla si el monto supera la deuda.
create or replace function _repartir_pago(
  p_equipo bigint, p_monto numeric, p_metodo text, p_fecha date,
  p_ref text, p_archivo text, p_nota text, p_cargo_ids bigint[] default null)
returns integer
language plpgsql security definer set search_path = public as $$
declare r record; v_resta numeric := p_monto; v_aplica numeric; v_n integer := 0;
begin
  for r in
    select c.id, c.monto - coalesce((select sum(monto) from pagos where cargo_id = c.id), 0) as saldo
    from cargos c
    where c.equipo_id = p_equipo and not c.anulado
      and (p_cargo_ids is null or c.id = any (p_cargo_ids))
    order by c.vence_el nulls last, c.id
    for update of c
  loop
    exit when v_resta <= 0;
    if r.saldo <= 0 then continue; end if;
    v_aplica := least(r.saldo, v_resta);
    insert into pagos (cargo_id, monto, metodo, fecha, referencia, comprobante_url, nota)
    values (r.id, v_aplica, p_metodo, p_fecha, p_ref, p_archivo, p_nota);
    v_resta := v_resta - v_aplica;
    v_n := v_n + 1;
  end loop;
  if v_resta > 0 then
    raise exception 'el monto supera la deuda por $%', v_resta;
  end if;
  return v_n;
end $$;
revoke all on function _repartir_pago(bigint, numeric, text, date, text, text, text, bigint[])
  from public, anon, authenticated;

-- Cargar un pago directo (efectivo en la cancha, transferencia avisada por WhatsApp)
create or replace function registrar_pago_equipo(
  p_equipo bigint, p_monto numeric, p_metodo text, p_fecha date default current_date,
  p_nota text default null, p_cargo_ids bigint[] default null)
returns integer
language plpgsql security definer set search_path = public as $$
begin
  if not es_admin_pleno() then raise exception 'sin permiso'; end if;
  if p_monto is null or p_monto <= 0 then raise exception 'monto inválido'; end if;
  return _repartir_pago(p_equipo, p_monto, p_metodo, coalesce(p_fecha, current_date),
                        null, null, p_nota, p_cargo_ids);
end $$;
revoke all on function registrar_pago_equipo(bigint, numeric, text, date, text, bigint[]) from public, anon;
grant execute on function registrar_pago_equipo(bigint, numeric, text, date, text, bigint[]) to authenticated;

-- Aprobar un comprobante: crea los pagos y lo marca aprobado, todo junto.
create or replace function aprobar_comprobante(p_id bigint, p_cargo_ids bigint[] default null)
returns integer
language plpgsql security definer set search_path = public as $$
declare c comprobantes%rowtype; v_n integer;
begin
  if not es_admin_pleno() then raise exception 'sin permiso'; end if;
  select * into c from comprobantes where id = p_id for update;
  if not found then raise exception 'no existe'; end if;
  if c.estado <> 'pendiente' then raise exception 'ya está %', c.estado; end if;
  v_n := _repartir_pago(c.equipo_id, c.monto, c.metodo, c.fecha_pago,
                        'comprobante #' || c.id, c.archivo_path, c.nota, p_cargo_ids);
  update comprobantes set estado = 'aprobado', revisado_en = now(), revisado_por = auth.uid()
   where id = p_id;
  return v_n;
end $$;
revoke all on function aprobar_comprobante(bigint, bigint[]) from public, anon;
grant execute on function aprobar_comprobante(bigint, bigint[]) to authenticated;

create or replace function rechazar_comprobante(p_id bigint, p_motivo text)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if not es_admin_pleno() then raise exception 'sin permiso'; end if;
  update comprobantes
     set estado = 'rechazado', motivo_rechazo = nullif(left(p_motivo, 300), ''),
         revisado_en = now(), revisado_por = auth.uid()
   where id = p_id and estado = 'pendiente';
  if not found then raise exception 'no está pendiente'; end if;
end $$;
revoke all on function rechazar_comprobante(bigint, text) from public, anon;
grant execute on function rechazar_comprobante(bigint, text) to authenticated;

-- Generar cargos para todos los equipos de un torneo (ej. cuota de la fecha 9).
-- Se saltea a los que ya tienen un cargo con el mismo concepto y período.
create or replace function generar_cargos(
  p_torneo bigint, p_concepto bigint, p_periodo text, p_monto numeric, p_vence date default null)
returns integer
language plpgsql security definer set search_path = public as $$
declare v_n integer;
begin
  if not es_admin_pleno() then raise exception 'sin permiso'; end if;
  if p_monto is null or p_monto <= 0 then raise exception 'monto inválido'; end if;
  insert into cargos (torneo_id, equipo_id, concepto_id, periodo, monto, vence_el)
  select i.torneo_id, i.equipo_id, p_concepto, p_periodo, p_monto, p_vence
  from inscripciones i
  where i.torneo_id = p_torneo
    and not exists (select 1 from cargos c
                    where c.torneo_id = i.torneo_id and c.equipo_id = i.equipo_id
                      and c.concepto_id is not distinct from p_concepto
                      and c.periodo is not distinct from p_periodo and not c.anulado);
  get diagnostics v_n = row_count;
  return v_n;
end $$;
revoke all on function generar_cargos(bigint, bigint, text, numeric, date) from public, anon;
grant execute on function generar_cargos(bigint, bigint, text, numeric, date) to authenticated;

-- Resumen de la plata por equipo, para el panel
create or replace view v_deuda_equipos as
select e.id as equipo_id, e.nombre as equipo,
       coalesce(sum(c.monto), 0)                                as cargado,
       coalesce(sum(pg.p), 0)                                   as pagado,
       coalesce(sum(c.monto), 0) - coalesce(sum(pg.p), 0)       as saldo,
       count(*) filter (where c.id is not null
                          and c.monto - coalesce(pg.p, 0) > 0)  as cargos_impagos,
       (select count(*) from comprobantes k
         where k.equipo_id = e.id and k.estado = 'pendiente')   as comprobantes_pendientes
from equipos e
left join cargos c on c.equipo_id = e.id and not c.anulado
left join lateral (select sum(monto) p from pagos where cargo_id = c.id) pg on true
group by e.id, e.nombre;
alter view v_deuda_equipos set (security_invoker = true);
revoke all on v_deuda_equipos from anon;

-- ---------- 6. sponsors ----------
create or replace view v_sponsors_activos as
select id, nombre, nivel, logo_url, link, texto, orden
from sponsors
where activo
  and (desde is null or desde <= current_date)
  and (hasta is null or hasta >= current_date);
alter view v_sponsors_activos set (security_invoker = true);
grant select on v_sponsors_activos to anon, authenticated;

create or replace function sponsor_click(p_id bigint, p_lugar text default null)
returns void
language sql security definer set search_path = public as
$$ insert into sponsor_clicks (sponsor_id, lugar)
   select id, left(p_lugar, 40) from sponsors where id = p_id and activo $$;
revoke all on function sponsor_click(bigint, text) from public;
grant execute on function sponsor_click(bigint, text) to anon, authenticated;

create or replace view v_sponsor_stats as
select s.id as sponsor_id, s.nombre, s.nivel, s.activo,
       count(k.id) as clics_total,
       count(k.id) filter (where k.creado_en >= now() - interval '30 days') as clics_30d
from sponsors s left join sponsor_clicks k on k.sponsor_id = s.id
group by s.id, s.nombre, s.nivel, s.activo;
alter view v_sponsor_stats set (security_invoker = true);
revoke all on v_sponsor_stats from anon;

-- ---------- 7. config nueva ----------
delete from config where clave = 'cuota_por_fecha';   -- era un valor inventado
insert into config (clave, valor) values
  ('sponsors_popup',     '{"activo": false, "frecuencia_horas": 24}'),
  ('fuente_tienda',      '"sheet"'),
  ('fuente_instagram',   '"sheet"'),
  ('horarios_fecha',     '{"dia": "domingo", "desde": "13:30", "lugar": "Maestro Santana 335, Tigre"}'),
  ('ascensos_descensos', '{"suben": null, "bajan": null}'),
  ('seccion_palmares',   'true')
on conflict (clave) do nothing;

-- ---------- 8. un link privado por equipo ----------
insert into equipo_tokens (equipo_id)
select id from equipos e
where not exists (select 1 from equipo_tokens k where k.equipo_id = e.id);

-- ---------- 9. Storage ----------
-- Buckets públicos para lo que se muestra en el sitio, uno privado para comprobantes.
-- Si el SQL Editor no tiene permiso sobre "storage", se crean a mano (ver LEEME).
do $$
begin
  if to_regclass('storage.buckets') is null then
    raise notice 'storage.buckets no existe acá: saltear la sección de Storage';
    return;
  end if;

  insert into storage.buckets (id, name, public) values
    ('escudos','escudos',true), ('productos','productos',true),
    ('sponsors','sponsors',true), ('instagram','instagram',true)
  on conflict (id) do update set public = true;

  insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('comprobantes','comprobantes',false, 5242880,
          array['image/jpeg','image/png','image/webp','application/pdf'])
  on conflict (id) do update set public = false, file_size_limit = 5242880,
    allowed_mime_types = array['image/jpeg','image/png','image/webp','application/pdf'];
end $$;

do $$
begin
  if to_regclass('storage.objects') is null then return; end if;

  drop policy if exists "ts admin sube imagenes" on storage.objects;
  create policy "ts admin sube imagenes" on storage.objects
    for all to authenticated
    using (bucket_id in ('escudos','productos','sponsors','instagram') and es_admin_pleno())
    with check (bucket_id in ('escudos','productos','sponsors','instagram') and es_admin_pleno());

  drop policy if exists "ts todos ven imagenes" on storage.objects;
  create policy "ts todos ven imagenes" on storage.objects
    for select to anon, authenticated
    using (bucket_id in ('escudos','productos','sponsors','instagram'));

  -- El capitán sube a la carpeta de su token. No puede leer ni pisar nada.
  drop policy if exists "ts capitan sube comprobante" on storage.objects;
  create policy "ts capitan sube comprobante" on storage.objects
    for insert to anon, authenticated
    with check (bucket_id = 'comprobantes' and token_valido((storage.foldername(name))[1]));

  -- El admin ve y borra comprobantes.
  drop policy if exists "ts admin ve comprobantes" on storage.objects;
  create policy "ts admin ve comprobantes" on storage.objects
    for select to authenticated
    using (bucket_id = 'comprobantes' and es_admin_pleno());
  drop policy if exists "ts admin borra comprobantes" on storage.objects;
  create policy "ts admin borra comprobantes" on storage.objects
    for delete to authenticated
    using (bucket_id = 'comprobantes' and es_admin_pleno());
end $$;
