-- ============================================================
-- Torneo Santana · ajustes después de la primera prueba del panel
-- Correr DESPUÉS de 12-etapa2.sql. Idempotente.
--
--  1. Borrar torneos: el "hereda_de" bloqueaba el borrado, y un torneo
--     con plata registrada se borraba con sus cuotas (en cascada). Ahora:
--     se puede borrar, salvo que tenga pagos; para eso, ocultarlo.
--  2. Horarios por torneo, con días alternados semana por medio
--     (Verano: sábado masculino / domingo femenino, y al revés).
--  3. Configuración del playoff por copa.
--  4. Textos del sitio editables (descripción, reglas, mapa, temporada).
--  5. Sponsors: texto del botón.
-- ============================================================

-- ---------- 1. borrar torneos ----------
alter table torneos drop constraint if exists torneos_hereda_de_fkey;
alter table torneos add constraint torneos_hereda_de_fkey
  foreign key (hereda_de) references torneos(id) on delete set null;

-- Las cuotas ya no se borran solas con el torneo.
alter table cargos drop constraint if exists cargos_torneo_id_fkey;
alter table cargos add constraint cargos_torneo_id_fkey
  foreign key (torneo_id) references torneos(id) on delete restrict;

-- Qué se pierde si se borra (para mostrarlo antes de confirmar)
create or replace function info_borrado_torneo(p_id bigint)
returns table (fechas bigint, partidos_jugados bigint, inscripciones bigint,
               sanciones bigint, campeones bigint, cuotas bigint, pagos bigint,
               torneos_que_heredan text)
language sql stable security definer set search_path = public as $$
  select
    (select count(*) from fechas where torneo_id = p_id),
    (select count(*) from partidos p join fechas f on f.id = p.fecha_id
      where f.torneo_id = p_id and p.sets_local is not null),
    (select count(*) from inscripciones where torneo_id = p_id),
    (select count(*) from sanciones where torneo_id = p_id),
    (select count(*) from palmares where torneo_id = p_id),
    (select count(*) from cargos where torneo_id = p_id),
    (select count(*) from pagos pg join cargos c on c.id = pg.cargo_id where c.torneo_id = p_id),
    (select string_agg(nombre, ', ') from torneos where hereda_de = p_id)
  where es_admin_pleno()
$$;
revoke all on function info_borrado_torneo(bigint) from public, anon;
grant execute on function info_borrado_torneo(bigint) to authenticated;

create or replace function borrar_torneo(p_id bigint) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not es_admin_pleno() then raise exception 'sin permiso'; end if;
  if exists (select 1 from pagos pg join cargos c on c.id = pg.cargo_id where c.torneo_id = p_id) then
    raise exception 'Este torneo tiene pagos registrados. No se puede borrar: ocultalo (visible = no).';
  end if;
  delete from cargos where torneo_id = p_id;     -- cuotas sin ningún pago
  delete from torneos where id = p_id;           -- fechas, partidos, inscripciones, etc. en cascada
  if not found then raise exception 'El torneo no existe'; end if;
end $$;
revoke all on function borrar_torneo(bigint) from public, anon;
grant execute on function borrar_torneo(bigint) to authenticated;

-- ---------- 2. horarios por torneo ----------
-- Rama del torneo, para la etiqueta de la portada
alter table torneos add column if not exists categoria text not null default 'mixto';
alter table torneos drop constraint if exists torneos_categoria_check;
alter table torneos add constraint torneos_categoria_check
  check (categoria in ('mixto','masculino','femenino'));

-- Un torneo puede tener varios días. dia_semana: 1 lunes … 6 sábado, 7 domingo.
-- 'quincenal' = semana por medio, contando desde la fecha "desde_el".
create table if not exists horarios_torneo (
  id          bigint generated always as identity primary key,
  torneo_id   bigint not null references torneos(id) on delete cascade,
  dia_semana  smallint not null check (dia_semana between 1 and 7),
  hora        text not null default '13:30' check (hora ~ '^[0-2][0-9]:[0-5][0-9]$'),
  lugar       text,
  frecuencia  text not null default 'semanal' check (frecuencia in ('semanal','quincenal')),
  desde_el    date,
  hasta_el    date,
  nota        text,
  constraint horarios_quincenal_ancla check (frecuencia = 'semanal' or desde_el is not null),
  constraint horarios_ancla_dia check (desde_el is null or extract(isodow from desde_el) = dia_semana)
);
create index if not exists horarios_torneo_idx on horarios_torneo (torneo_id);
alter table horarios_torneo enable row level security;
drop policy if exists "lectura publica" on horarios_torneo;
create policy "lectura publica" on horarios_torneo for select using (true);
drop policy if exists "escribe admin pleno" on horarios_torneo;
create policy "escribe admin pleno" on horarios_torneo for all to authenticated
  using (es_admin_pleno()) with check (es_admin_pleno());
grant select on horarios_torneo to anon, authenticated;
grant insert, update, delete on horarios_torneo to authenticated;

-- Días de juego que salen de los horarios, entre dos fechas
create or replace function jornadas_entre(p_desde date, p_hasta date, p_torneo bigint default null)
returns table (dia date, torneo_id bigint, torneo text, categoria text,
               hora text, lugar text, nota text, fecha_numero int)
language sql stable security invoker set search_path = public as $$
  select d::date, t.id, t.nombre, t.categoria, h.hora,
         coalesce(h.lugar, (select valor->>'lugar' from config where clave = 'horarios_fecha')),
         h.nota, f.numero
  from horarios_torneo h
  join torneos t on t.id = h.torneo_id
  cross join generate_series(greatest(p_desde, coalesce(h.desde_el, p_desde)),
                             least(p_hasta, coalesce(h.hasta_el, p_hasta)),
                             interval '1 day') d
  left join fechas f on f.torneo_id = t.id and f.dia = d::date
  where extract(isodow from d) = h.dia_semana
    and (h.frecuencia = 'semanal' or ((d::date - h.desde_el) / 7) % 2 = 0)
    and (p_torneo is null or t.id = p_torneo)
  order by 1, 4, 3
$$;
grant execute on function jornadas_entre(date, date, bigint) to anon, authenticated;

-- Para la portada: las próximas jornadas de los torneos que se están jugando
create or replace function proximas_jornadas(p_cuantas int default 4)
returns table (dia date, torneo_id bigint, torneo text, categoria text,
               hora text, lugar text, nota text, fecha_numero int)
language sql stable security invoker set search_path = public as $$
  select j.* from jornadas_entre(current_date, current_date + 120) j
  join torneos t on t.id = j.torneo_id and t.activo and t.visible
  limit greatest(p_cuantas, 0)
$$;
grant execute on function proximas_jornadas(int) to anon, authenticated;

-- Para el generador de fixture: los N días de juego de un torneo
create or replace function fechas_sugeridas(p_torneo bigint, p_cuantas int, p_desde date default null)
returns setof date
language sql stable security invoker set search_path = public as $$
  select dia from jornadas_entre(
           coalesce(p_desde,
                    (select min(desde_el) from horarios_torneo where torneo_id = p_torneo),
                    current_date),
           coalesce(p_desde, current_date) + 730, p_torneo)
  limit greatest(p_cuantas, 0)
$$;
grant execute on function fechas_sugeridas(bigint, int, date) to anon, authenticated;

-- ---------- 3. playoff por copa ----------
-- jsonb, claves:
--   activo           bool   se juega playoff en este torneo
--   siembra_de       id     torneo cuyas posiciones arman las llaves (null = este)
--   clasifican       int    cuántos entran (null = todos)
--   cruce            text   '1_vs_ultimo'
--   tercer_puesto    bool
--   mejor_de         int    3 ó 5, rondas previas
--   mejor_de_final   int    3 ó 5
alter table torneos add column if not exists playoff jsonb;
update torneos set playoff = jsonb_build_object(
  'activo', true, 'siembra_de', null, 'clasifican', null, 'cruce', '1_vs_ultimo',
  'tercer_puesto', true, 'mejor_de', 3, 'mejor_de_final', 5)
where nombre in ('Copa de Oro 2026','Copa de Plata 2026') and playoff is null;

-- ---------- 4. textos del sitio ----------
insert into config (clave, valor) values ('sitio', jsonb_build_object(
  'temporada',       'Temporada 2026',
  'titulo',          'Bienvenidos al Torneo Santana',
  'descripcion',     'El torneo de voley mixto mas emocionante de la zona. Competencia amateur abierta a todos los equipos que quieran participar. ¡Veni a disfrutar del mejor voley!',
  'fecha_inicio',    '2026-08-15',
  'fecha_fin_texto', 'Diciembre a confirmar',
  'direccion',       'Maestro Santana 335, B1642 BQH, Provincia de Buenos Aires',
  'maps_url',        null,
  'reglas', jsonb_build_array(
     'Torneo de voley MIXTO: minimo 3 mujeres en cancha en todo momento',
     'Partidos al mejor de 3 sets',
     'Sets a 25 puntos (3er set a 15 puntos)',
     '2 puntos de diferencia para ganar el set',
     'Se otorgan 4 puntos por victoria'),
  'reglamento_url',  null))
on conflict (clave) do nothing;

-- ---------- 5. sponsors ----------
alter table sponsors add column if not exists boton text;

create or replace view v_sponsors_activos as
select id, nombre, nivel, logo_url, link, texto, orden, boton
from sponsors
where activo
  and (desde is null or desde <= current_date)
  and (hasta is null or hasta >= current_date);
alter view v_sponsors_activos set (security_invoker = true);
grant select on v_sponsors_activos to anon, authenticated;
