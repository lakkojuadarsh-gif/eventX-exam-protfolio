-- EventX database schema for Supabase PostgreSQL.
-- Run in the Supabase SQL Editor on a fresh project/schema.

create extension if not exists pgcrypto;

create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text,
  created_at timestamptz not null default now()
);

create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  event_date timestamptz not null,
  max_team_size integer not null default 4 check (max_team_size between 1 and 20),
  created_at timestamptz not null default now()
);

create table if not exists public.registrations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  event_id uuid not null references public.events(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint registrations_user_event_unique unique (user_id, event_id)
);

create table if not exists public.teams (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 2 and 60),
  leader_id uuid not null references public.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.team_members (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  user_id uuid not null references public.users(id) on delete cascade,
  joined_at timestamptz not null default now(),
  constraint team_members_team_user_unique unique (team_id, user_id),
  constraint team_members_user_one_team_per_event unique (user_id, team_id)
);

create index if not exists registrations_user_idx on public.registrations(user_id);
create index if not exists registrations_event_idx on public.registrations(event_id);
create index if not exists teams_event_idx on public.teams(event_id);
create index if not exists teams_leader_idx on public.teams(leader_id);
create index if not exists team_members_user_idx on public.team_members(user_id);

-- Keep a public.users profile row in sync with Supabase Auth.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.users (id, email, full_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', '')
  )
  on conflict (id) do update
    set email = excluded.email,
        full_name = coalesce(nullif(excluded.full_name, ''), public.users.full_name);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_eventx on auth.users;
create trigger on_auth_user_created_eventx
after insert or update of email on auth.users
for each row execute procedure public.handle_new_user();

-- Backfill profiles for accounts that existed before this schema was installed.
insert into public.users (id, email, full_name)
select id, email, coalesce(raw_user_meta_data ->> 'full_name', '')
from auth.users
where email is not null
on conflict (id) do update set email = excluded.email;

alter table public.users enable row level security;
alter table public.events enable row level security;
alter table public.registrations enable row level security;
alter table public.teams enable row level security;
alter table public.team_members enable row level security;

-- SECURITY DEFINER helpers avoid recursive RLS evaluation between teams and team_members.
create or replace function public.eventx_is_team_leader(team_uuid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.teams t
    where t.id = team_uuid and t.leader_id = (select auth.uid())
  );
$$;

revoke all on function public.eventx_is_team_leader(uuid) from public;
grant execute on function public.eventx_is_team_leader(uuid) to authenticated;

-- Remove policies of the same names to make this section re-runnable.
drop policy if exists "Profiles are readable by their owner" on public.users;
drop policy if exists "Profiles are updatable by their owner" on public.users;
drop policy if exists "Events are publicly readable" on public.events;
drop policy if exists "Users read own registrations" on public.registrations;
drop policy if exists "Users create own registrations" on public.registrations;
drop policy if exists "Users delete own registrations" on public.registrations;
drop policy if exists "Participants read their teams" on public.teams;
drop policy if exists "Registered users create own teams" on public.teams;
drop policy if exists "Leaders update their teams" on public.teams;
drop policy if exists "Leaders delete their teams" on public.teams;
drop policy if exists "Participants read team membership" on public.team_members;
drop policy if exists "Leaders add team members" on public.team_members;
drop policy if exists "Leaders remove team members" on public.team_members;

create policy "Profiles are readable by their owner"
on public.users for select to authenticated
using (id = (select auth.uid()));

create policy "Profiles are updatable by their owner"
on public.users for update to authenticated
using (id = (select auth.uid()))
with check (id = (select auth.uid()));

create policy "Events are publicly readable"
on public.events for select to anon, authenticated
using (true);

create policy "Users read own registrations"
on public.registrations for select to authenticated
using (user_id = (select auth.uid()));

create policy "Users create own registrations"
on public.registrations for insert to authenticated
with check (
  user_id = (select auth.uid())
  and exists (select 1 from public.events e where e.id = event_id)
);

create policy "Users delete own registrations"
on public.registrations for delete to authenticated
using (user_id = (select auth.uid()));

create policy "Participants read their teams"
on public.teams for select to authenticated
using (
  leader_id = (select auth.uid())
  or exists (
    select 1 from public.team_members tm
    where tm.team_id = id and tm.user_id = (select auth.uid())
  )
);

create policy "Registered users create own teams"
on public.teams for insert to authenticated
with check (
  leader_id = (select auth.uid())
  and exists (
    select 1 from public.registrations r
    where r.event_id = teams.event_id and r.user_id = (select auth.uid())
  )
);

create policy "Leaders update their teams"
on public.teams for update to authenticated
using (leader_id = (select auth.uid()))
with check (leader_id = (select auth.uid()));

create policy "Leaders delete their teams"
on public.teams for delete to authenticated
using (leader_id = (select auth.uid()));

create policy "Participants read team membership"
on public.team_members for select to authenticated
using (
  user_id = (select auth.uid())
  or public.eventx_is_team_leader(team_id)
);

create policy "Leaders add team members"
on public.team_members for insert to authenticated
with check (
  public.eventx_is_team_leader(team_id)
  and exists (
    select 1
    from public.teams t
    join public.registrations r on r.event_id = t.event_id
    where t.id = team_id and r.user_id = team_members.user_id
  )
);

create policy "Leaders remove team members"
on public.team_members for delete to authenticated
using (
  public.eventx_is_team_leader(team_id)
  and user_id <> (select auth.uid())
);

-- Seed three sample hackathons. The title check avoids duplicate seed rows.
insert into public.events (title, description, event_date, max_team_size)
select seed.title, seed.description, seed.event_date::timestamptz, seed.max_team_size
from (values
  ('AI Innovation Hackathon', 'Build practical AI solutions for real-world problems. Explore machine learning, generative AI, and responsible innovation.', '2027-02-14 09:00:00+05:30', 4),
  ('ClimateTech Buildathon', 'Create technology that helps communities measure, reduce, and adapt to environmental challenges.', '2027-03-07 09:00:00+05:30', 5),
  ('FinTech Future Challenge', 'Design secure and inclusive financial technology experiences for the next generation.', '2027-04-18 09:00:00+05:30', 4)
) as seed(title, description, event_date, max_team_size)
where not exists (
  select 1 from public.events existing where existing.title = seed.title
);
