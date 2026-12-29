-- Universo 2027 — base de dados v2 (revisar antes de produção)
-- Execute no SQL Editor do Supabase. Nunca exponha service_role no navegador.

create table if not exists public.user_records (
  id uuid primary key,
  owner_id uuid not null references auth.users(id) on delete cascade,
  environment text not null check (environment in ('planner','atlas','central')),
  record_type text not null,
  payload jsonb not null default '{}'::jsonb,
  encrypted boolean not null default false,
  schema_version integer not null default 1 check (schema_version > 0),
  revision bigint not null default 1 check (revision > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  client_updated_at timestamptz
);

alter table public.user_records add column if not exists revision bigint not null default 1;
alter table public.user_records add column if not exists client_updated_at timestamptz;

create or replace function public.universo_record_touch()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  if tg_op = 'UPDATE' then
    new.revision := old.revision + 1;
    new.created_at := old.created_at;
  end if;
  return new;
end;
$$;

drop trigger if exists universo_record_touch on public.user_records;
create trigger universo_record_touch
before update on public.user_records
for each row execute function public.universo_record_touch();

alter table public.user_records enable row level security;
alter table public.user_records force row level security;

-- Recria políticas conhecidas para que esta migração seja repetível.
drop policy if exists "Users can read own records" on public.user_records;
drop policy if exists "Users can insert own records" on public.user_records;
drop policy if exists "Users can update own records" on public.user_records;
drop policy if exists "Users can soft-delete own records" on public.user_records;
drop policy if exists "record_select_own" on public.user_records;
drop policy if exists "record_insert_own" on public.user_records;
drop policy if exists "record_update_own" on public.user_records;

create policy "record_select_own" on public.user_records
  for select to authenticated using (auth.uid() = owner_id);
create policy "record_insert_own" on public.user_records
  for insert to authenticated with check (auth.uid() = owner_id);
create policy "record_update_own" on public.user_records
  for update to authenticated using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
-- Não há política DELETE: exclusões devem ser atualizações com deleted_at,
-- preservando recuperação e histórico. O cliente nunca apaga fisicamente.

create index if not exists user_records_owner_updated_idx
  on public.user_records(owner_id, updated_at desc);
create index if not exists user_records_owner_environment_idx
  on public.user_records(owner_id, environment, updated_at desc);
create index if not exists user_records_owner_active_idx
  on public.user_records(owner_id, id) where deleted_at is null;

comment on table public.user_records is
  'Envelopes de dados por proprietário. Conteúdo privado deve chegar criptografado pelo cliente; RLS não substitui criptografia.';
comment on column public.user_records.revision is
  'Revisão monotônica para controle otimista de concorrência; cliente deve detectar conflito, nunca sobrescrever silenciosamente.';
comment on column public.user_records.payload is
  'Para registros privados, armazenar somente envelope AES-GCM, nunca texto claro.';

-- FECHAMENTO DO CADASTRO PÚBLICO:
-- Desative "Allow new users to sign up" em Authentication > Settings > User Signups.
-- Crie a conta proprietária pelo painel/admin seguro antes de fechar o cadastro.
-- Não existe chave service_role nem provisionamento administrativo no frontend.
-- O dono do projeto Supabase administra infraestrutura, mas RLS restringe linhas
-- ao auth.uid(); para conteúdo privado, o servidor recebe apenas ciphertext.


-- Metadados do cofre: somente envelopes criptográficos de chaves, nunca a chave de dados em claro.
create table if not exists public.user_vaults (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  envelope jsonb not null,
  revision bigint not null default 1 check (revision > 0),
  updated_at timestamptz not null default now()
);
alter table public.user_vaults enable row level security;
alter table public.user_vaults force row level security;
drop policy if exists user_vaults_select_own on public.user_vaults;
drop policy if exists user_vaults_insert_own on public.user_vaults;
drop policy if exists user_vaults_update_own on public.user_vaults;
create policy user_vaults_select_own on public.user_vaults for select to authenticated using (auth.uid() = owner_id);
create policy user_vaults_insert_own on public.user_vaults for insert to authenticated with check (auth.uid() = owner_id);
create policy user_vaults_update_own on public.user_vaults for update to authenticated using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

-- Relações sem duplicar registros entre Planner, ATLAS e Central.
create table if not exists public.user_record_links (
  id uuid primary key,
  owner_id uuid not null references auth.users(id) on delete cascade,
  source_id uuid not null references public.user_records(id) on delete cascade,
  target_id uuid not null references public.user_records(id) on delete cascade,
  relation_type text not null,
  created_at timestamptz not null default now(),
  check (source_id <> target_id),
  unique(owner_id, source_id, target_id, relation_type)
);
alter table public.user_record_links enable row level security;
alter table public.user_record_links force row level security;
drop policy if exists record_links_select_own on public.user_record_links;
drop policy if exists record_links_insert_own on public.user_record_links;
drop policy if exists record_links_delete_own on public.user_record_links;
create policy record_links_select_own on public.user_record_links for select to authenticated using (auth.uid() = owner_id);
create policy record_links_insert_own on public.user_record_links for insert to authenticated with check (auth.uid() = owner_id);
create policy record_links_delete_own on public.user_record_links for delete to authenticated using (auth.uid() = owner_id);

-- Desative cadastro público no painel Supabase depois de provisionar a conta proprietária.
-- Nunca coloque service_role no frontend.

-- Impede que vínculos criem relações entre registros de proprietários diferentes.
create or replace function public.universo_validate_link_owner()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.user_records r
    where r.id = new.source_id and r.owner_id = auth.uid()
  ) then
    raise exception 'source_id não pertence ao usuário autenticado';
  end if;
  if not exists (
    select 1 from public.user_records r
    where r.id = new.target_id and r.owner_id = auth.uid()
  ) then
    raise exception 'target_id não pertence ao usuário autenticado';
  end if;
  if new.owner_id <> auth.uid() then
    raise exception 'owner_id inválido';
  end if;
  return new;
end;
$$;
drop trigger if exists universo_validate_link_owner on public.user_record_links;
create trigger universo_validate_link_owner
before insert or update on public.user_record_links
for each row execute function public.universo_validate_link_owner();
