create table if not exists public.todo_sync (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null default '{"todos":[]}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.todo_sync enable row level security;

drop policy if exists "Users can read their own tasks" on public.todo_sync;
create policy "Users can read their own tasks"
  on public.todo_sync for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can create their own tasks" on public.todo_sync;
create policy "Users can create their own tasks"
  on public.todo_sync for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own tasks" on public.todo_sync;
create policy "Users can update their own tasks"
  on public.todo_sync for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'todo_sync'
  ) then
    execute 'alter publication supabase_realtime add table public.todo_sync';
  end if;
end
$$;
