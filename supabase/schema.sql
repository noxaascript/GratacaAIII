-- Run this in Supabase SQL editor.
-- Required extensions
create extension if not exists "pgcrypto";

-- Chat sessions
create table if not exists public.chat_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text,
  created_at timestamptz not null default now()
);

-- Chat messages
create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.chat_sessions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('system','user','assistant')),
  content text not null,
  created_at timestamptz not null default now()
);

-- Provider API keys (encrypted_key is encrypted by the Next.js server, not Postgres)
create table if not exists public.api_keys (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  provider text not null,
  encrypted_key text not null,
  masked text not null,
  created_at timestamptz not null default now(),
  unique (user_id, provider)
);

-- Enable RLS (recommended)
alter table public.chat_sessions enable row level security;
alter table public.chat_messages enable row level security;
alter table public.api_keys enable row level security;

-- Policies
create policy "chat_sessions: owner can read"
  on public.chat_sessions for select
  using (auth.uid() = user_id);

create policy "chat_sessions: owner can write"
  on public.chat_sessions for insert
  with check (auth.uid() = user_id);

create policy "chat_sessions: owner can update"
  on public.chat_sessions for update
  using (auth.uid() = user_id);

create policy "chat_sessions: owner can delete"
  on public.chat_sessions for delete
  using (auth.uid() = user_id);

create policy "chat_messages: owner can read"
  on public.chat_messages for select
  using (auth.uid() = user_id);

create policy "chat_messages: owner can write"
  on public.chat_messages for insert
  with check (auth.uid() = user_id);

create policy "api_keys: owner can read"
  on public.api_keys for select
  using (auth.uid() = user_id);

create policy "api_keys: owner can write"
  on public.api_keys for insert
  with check (auth.uid() = user_id);

create policy "api_keys: owner can update"
  on public.api_keys for update
  using (auth.uid() = user_id);

create policy "api_keys: owner can delete"
  on public.api_keys for delete
  using (auth.uid() = user_id);

