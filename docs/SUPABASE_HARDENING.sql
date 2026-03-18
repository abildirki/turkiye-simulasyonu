-- Türkiye Simülasyonu - Security hardening patch (run in Supabase SQL editor)
-- Goal: prevent deface/spam + stop leaking fingerprint via public SELECT.

-- 0) Constraints (safe-ish)
-- Postgres doesn't support ADD CONSTRAINT IF NOT EXISTS.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'captions_text_len'
  ) THEN
    ALTER TABLE public.captions
      ADD CONSTRAINT captions_text_len CHECK (char_length(text) BETWEEN 1 AND 240);
  END IF;
END $$;

-- 1) Tighten days writes: allow only today's row insert from anon; no update.
drop policy if exists "days_insert" on public.days;
drop policy if exists "days_update" on public.days;

create policy "days_insert" on public.days
for insert
with check (day_key = current_date);

-- 2) Captions: client can only create pending captions.
drop policy if exists "captions_insert" on public.captions;
create policy "captions_insert" on public.captions
for insert
with check (status = 'pending');

-- 3) Votes & captions: keep inserts, remove public SELECT (avoid fingerprint leak)
drop policy if exists "absurd_read" on public.absurd_votes;
drop policy if exists "caption_votes_read" on public.caption_votes;
drop policy if exists "captions_read" on public.captions;

-- 4) Replace client-side reads with RPCs (SECURITY DEFINER)
-- Note: SECURITY DEFINER functions run with the privileges of the function owner.
-- In Supabase SQL editor, these will usually be owned by postgres.

create or replace function public.get_absurd_avg(p_day_id uuid)
returns int
language sql
security definer
set search_path = public
as $$
  select coalesce(round(avg(value))::int, 0)
  from public.absurd_votes
  where day_id = p_day_id;
$$;

create or replace function public.has_absurd_vote(p_day_id uuid, p_fingerprint text)
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists(
    select 1 from public.absurd_votes
    where day_id = p_day_id and fingerprint = p_fingerprint
  );
$$;

create or replace function public.get_captions_for_day(p_day_id uuid, p_limit int default 200)
returns table (
  id uuid,
  text text,
  created_at timestamptz,
  score int
)
language sql
security definer
set search_path = public
as $$
  select
    c.id,
    c.text,
    c.created_at,
    coalesce(sum(v.value), 0)::int as score
  from public.captions c
  left join public.caption_votes v on v.caption_id = c.id
  where c.day_id = p_day_id
    and c.status = 'approved'
  group by c.id
  order by score desc, c.created_at desc
  limit greatest(1, least(p_limit, 500));
$$;

create or replace function public.get_recent_captions(p_limit int default 500)
returns table (
  id uuid,
  text text,
  created_at timestamptz,
  score int
)
language sql
security definer
set search_path = public
as $$
  select
    c.id,
    c.text,
    c.created_at,
    coalesce(sum(v.value), 0)::int as score
  from public.captions c
  left join public.caption_votes v on v.caption_id = c.id
  where c.status = 'approved'
  group by c.id
  order by c.created_at desc
  limit greatest(1, least(p_limit, 2000));
$$;

create or replace function public.get_archive_rows(p_days int default 30)
returns table (
  day_id uuid,
  day_key date,
  version text,
  seed_prompt text,
  winner_text text,
  winner_score int
)
language sql
security definer
set search_path = public
as $$
  with d as (
    select id, day_key, version, seed_prompt
    from public.days
    order by day_key desc
    limit greatest(1, least(p_days, 60))
  ), scored as (
    select
      c.day_id,
      c.text,
      coalesce(sum(v.value), 0)::int as score,
      max(c.created_at) as created_at
    from public.captions c
    left join public.caption_votes v on v.caption_id = c.id
    where c.status = 'approved'
    group by c.day_id, c.id, c.text
  ), ranked as (
    select
      s.day_id,
      s.text,
      s.score,
      row_number() over (partition by s.day_id order by s.score desc, s.created_at desc) as rn
    from scored s
  )
  select
    d.id as day_id,
    d.day_key,
    d.version,
    d.seed_prompt,
    r.text as winner_text,
    r.score as winner_score
  from d
  left join ranked r on r.day_id = d.id and r.rn = 1
  order by d.day_key desc;
$$;

create or replace function public.has_caption_for_day(p_day_id uuid, p_fingerprint text)
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists(
    select 1 from public.captions
    where day_id = p_day_id and fingerprint = p_fingerprint
  );
$$;

-- Allow anon/client to call these RPCs
grant execute on function public.get_absurd_avg(uuid) to anon, authenticated;
grant execute on function public.has_absurd_vote(uuid, text) to anon, authenticated;
grant execute on function public.get_captions_for_day(uuid, int) to anon, authenticated;
grant execute on function public.get_recent_captions(int) to anon, authenticated;
grant execute on function public.get_archive_rows(int) to anon, authenticated;
grant execute on function public.has_caption_for_day(uuid, text) to anon, authenticated;
