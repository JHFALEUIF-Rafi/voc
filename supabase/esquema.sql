-- =====================================================================
-- VOC · esquema de base de datos para Supabase (PostgreSQL)
--
-- Cómo usarlo: Supabase → SQL Editor → New query → pega este archivo
-- completo → Run. Se puede ejecutar más de una vez sin romper nada.
--
-- Qué crea:
--   · 9 tablas: empresas, equipo, bancos, pagadores, facturas, ofertas,
--     operaciones, movimientos, notificaciones y auditoria
--   · reglas RLS: cada PYME ve solo lo suyo; el equipo VOC ve todo
--   · el código VOC-0001, VOC-0002… sale de una secuencia de la base
--   · un bucket privado "facturas" en Storage para los XML
--   · tiempo real (Realtime) para que los cambios lleguen al instante
-- =====================================================================

-- ---------- tablas ----------
create table if not exists public.empresas (
  id      uuid primary key references auth.users(id) on delete cascade,
  razon   text not null,
  ruc     text not null check (ruc ~ '^[0-9]{13}$'),
  email   text not null,
  cel     text,
  cupo    numeric(14,2) not null default 50000 check (cupo between 0 and 60000),
  demo    boolean not null default false,
  creado  timestamptz not null default now()
);
comment on table public.empresas is 'PYMES registradas. El id es el del usuario de Supabase Auth.';

create table if not exists public.equipo (
  user_id uuid primary key references auth.users(id) on delete cascade,
  creado  timestamptz not null default now()
);
comment on table public.equipo is 'Usuarios del equipo VOC (panel interno). Solo se edita desde el SQL Editor.';

create table if not exists public.bancos (
  id      text primary key,
  cuenta  uuid not null references public.empresas(id) on delete cascade,
  banco   text not null,
  tipo    text not null default 'Corriente',
  ult4    text not null check (ult4 ~ '^[0-9]{4}$'),
  creado  timestamptz not null default now()
);

create table if not exists public.pagadores (
  ruc         text primary key,
  nombre      text not null,
  sem         text check (sem in ('verde','amarillo','rojo')),
  actualizado timestamptz not null default now()
);

create table if not exists public.facturas (
  id          text primary key,
  cuenta      uuid not null references public.empresas(id) on delete cascade,
  archivo     jsonb,
  xml         text,
  clave       text not null check (clave ~ '^[0-9]{49}$'),
  numero      text,
  pagador_ruc text,
  pagador     text,
  emision     date,
  total       numeric(14,2) check (total > 0),
  venc        date,
  sri         text,
  creado      timestamptz not null default now()
);

create table if not exists public.ofertas (
  id       text primary key,
  cuenta   uuid not null references public.empresas(id) on delete cascade,
  factura  text references public.facturas(id) on delete cascade,
  monto    numeric(14,2),
  ant      numeric(14,2),
  dias     integer,
  meses    numeric,
  interes  numeric(14,2),
  costo    numeric(14,2),
  saldo    numeric(14,2),
  pct_ant  numeric,
  tasa     numeric,
  tarifa   numeric(14,2),
  sem      text,
  vence    timestamptz,
  decision text check (decision in ('aceptada','rechazada')),
  decidido timestamptz,
  creado   timestamptz not null default now()
);

create sequence if not exists public.operaciones_codigo_seq;

create table if not exists public.operaciones (
  id          text primary key,
  codigo      text not null unique default ('VOC-' || lpad(nextval('public.operaciones_codigo_seq')::text, 4, '0')),
  cuenta      uuid not null references public.empresas(id) on delete cascade,
  factura     text references public.facturas(id) on delete cascade,
  oferta      text references public.ofertas(id) on delete cascade,
  clave       text not null,
  numero      text,
  pagador_ruc text,
  pagador     text,
  monto       numeric(14,2),
  ant         numeric(14,2),
  costo       numeric(14,2),
  interes     numeric(14,2),
  saldo       numeric(14,2),
  dias        integer,
  venc        date,
  banco       text,
  ult4        text,
  terminos    boolean not null default false,
  firma_id    text,
  firmado     timestamptz,
  contrato    jsonb,
  estado      text not null default 'revision' check (estado in ('revision','desembolsada','porcobrar','cobrada','rechazada')),
  historial   jsonb not null default '[]'::jsonb,
  creado      timestamptz not null default now()
);
-- Una factura (clave de acceso) se anticipa una sola vez, aunque la suban dos empresas distintas.
create unique index if not exists operaciones_clave_vigente on public.operaciones (clave) where estado <> 'rechazada';

create table if not exists public.movimientos (
  id     text primary key,
  cuenta uuid not null references public.empresas(id) on delete cascade,
  texto  text,
  monto  numeric(14,2),
  op     text,
  fecha  timestamptz not null default now()
);

create table if not exists public.notificaciones (
  id     text primary key,
  cuenta uuid not null references public.empresas(id) on delete cascade,
  titulo text,
  texto  text,
  leida  boolean not null default false,
  fecha  timestamptz not null default now()
);

create table if not exists public.auditoria (
  id      text primary key,
  cuenta  uuid references public.empresas(id) on delete cascade,
  accion  text not null,
  detalle text,
  fecha   timestamptz not null default now()
);

create index if not exists bancos_cuenta_idx         on public.bancos (cuenta);
create index if not exists facturas_cuenta_idx       on public.facturas (cuenta);
create index if not exists ofertas_cuenta_idx        on public.ofertas (cuenta);
create index if not exists operaciones_cuenta_idx    on public.operaciones (cuenta);
create index if not exists movimientos_cuenta_idx    on public.movimientos (cuenta);
create index if not exists notificaciones_cuenta_idx on public.notificaciones (cuenta);
create index if not exists auditoria_cuenta_idx      on public.auditoria (cuenta);

-- ---------- funciones ----------
-- ¿El usuario actual pertenece al equipo VOC?
create or replace function public.es_equipo() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.equipo where user_id = auth.uid());
$$;

-- Devuelve el código de la operación que ya anticipó esa clave (o null).
-- Revisa todas las empresas sin exponer sus datos.
create or replace function public.clave_anticipada(p_clave text) returns text
language sql stable security definer set search_path = public as $$
  select codigo from public.operaciones where clave = p_clave and estado <> 'rechazada' limit 1;
$$;

revoke execute on function public.es_equipo() from public, anon;
revoke execute on function public.clave_anticipada(text) from public, anon;
grant execute on function public.es_equipo() to authenticated;
grant execute on function public.clave_anticipada(text) to authenticated;

-- La cuenta de demostración (demo@voc.ec) entra al equipo para poder usar el panel interno.
create or replace function public.al_crear_usuario() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if lower(new.email) = 'demo@voc.ec' then
    insert into public.equipo (user_id) values (new.id) on conflict do nothing;
  end if;
  return new;
end;
$$;
drop trigger if exists voc_al_crear_usuario on auth.users;
create trigger voc_al_crear_usuario after insert on auth.users
  for each row execute function public.al_crear_usuario();

-- ---------- permisos de la API ----------
grant usage on schema public to authenticated;
grant select, insert, update on all tables in schema public to authenticated;
grant usage, select on sequence public.operaciones_codigo_seq to authenticated;
revoke all on public.equipo from authenticated;
grant select on public.equipo to authenticated;

-- ---------- reglas RLS ----------
alter table public.empresas  enable row level security;
alter table public.equipo    enable row level security;
alter table public.pagadores enable row level security;

drop policy if exists "empresas: leer la propia o equipo" on public.empresas;
create policy "empresas: leer la propia o equipo" on public.empresas
  for select to authenticated using (id = auth.uid() or public.es_equipo());
drop policy if exists "empresas: crear la propia" on public.empresas;
create policy "empresas: crear la propia" on public.empresas
  for insert to authenticated with check (id = auth.uid());

drop policy if exists "equipo: ver mi fila" on public.equipo;
create policy "equipo: ver mi fila" on public.equipo
  for select to authenticated using (user_id = auth.uid());

drop policy if exists "pagadores: leer" on public.pagadores;
create policy "pagadores: leer" on public.pagadores for select to authenticated using (true);
drop policy if exists "pagadores: crear" on public.pagadores;
create policy "pagadores: crear" on public.pagadores for insert to authenticated with check (true);
drop policy if exists "pagadores: actualizar" on public.pagadores;
create policy "pagadores: actualizar" on public.pagadores for update to authenticated using (true) with check (true);

-- Tablas con dueño: cada fila pertenece a una empresa (columna "cuenta").
do $$
declare t text;
begin
  foreach t in array array['bancos','facturas','ofertas','operaciones','movimientos','notificaciones','auditoria'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "leer propias o equipo" on public.%I', t);
    execute format('create policy "leer propias o equipo" on public.%I for select to authenticated using (cuenta = auth.uid() or public.es_equipo())', t);
    execute format('drop policy if exists "crear propias o equipo" on public.%I', t);
    execute format('create policy "crear propias o equipo" on public.%I for insert to authenticated with check (cuenta = auth.uid() or public.es_equipo())', t);
  end loop;
end $$;

-- La PYME decide sus ofertas y marca sus notificaciones como leídas.
drop policy if exists "actualizar propias o equipo" on public.ofertas;
create policy "actualizar propias o equipo" on public.ofertas
  for update to authenticated using (cuenta = auth.uid() or public.es_equipo()) with check (cuenta = auth.uid() or public.es_equipo());
drop policy if exists "actualizar propias o equipo" on public.notificaciones;
create policy "actualizar propias o equipo" on public.notificaciones
  for update to authenticated using (cuenta = auth.uid() or public.es_equipo()) with check (cuenta = auth.uid() or public.es_equipo());

-- Solo el equipo VOC cambia el estado de una operación (desembolsar, notificar, cobrar).
drop policy if exists "actualizar solo equipo" on public.operaciones;
create policy "actualizar solo equipo" on public.operaciones
  for update to authenticated using (public.es_equipo()) with check (public.es_equipo());

-- ---------- Storage: XML de facturas ----------
insert into storage.buckets (id, name, public)
values ('facturas', 'facturas', false)
on conflict (id) do nothing;

drop policy if exists "facturas: subir a mi carpeta" on storage.objects;
create policy "facturas: subir a mi carpeta" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'facturas' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "facturas: leer mi carpeta o equipo" on storage.objects;
create policy "facturas: leer mi carpeta o equipo" on storage.objects
  for select to authenticated
  using (bucket_id = 'facturas' and ((storage.foldername(name))[1] = auth.uid()::text or public.es_equipo()));

-- ---------- tiempo real ----------
do $$
declare t text;
begin
  foreach t in array array['empresas','bancos','pagadores','facturas','ofertas','operaciones','movimientos','notificaciones','auditoria'] loop
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

-- ---------- opcional ----------
-- Dar acceso al panel interno a otro usuario (cambia el correo):
--   insert into public.equipo (user_id) select id from auth.users where email = 'persona@empresa.ec';
-- Reiniciar la cuenta demo (borra sus datos; se vuelve a crear limpia al pulsar
-- "Usar la cuenta de demostración"):
--   delete from auth.users where email = 'demo@voc.ec';
-- Reiniciar también la numeración VOC-0001 (solo si no hay otras empresas con operaciones):
--   alter sequence public.operaciones_codigo_seq restart with 1;
-- Quitarle el acceso de equipo a la cuenta demo:
--   delete from public.equipo where user_id = (select id from auth.users where email = 'demo@voc.ec');
