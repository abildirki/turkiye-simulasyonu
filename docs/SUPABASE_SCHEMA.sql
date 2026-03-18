-- Türkiye Simülasyonu (MVP) - Supabase schema
-- Run in Supabase SQL editor.

-- 1) days (günün versiyonu + prompt)
create table if not exists public.days (
  id uuid primary key default gen_random_uuid(),
  day_key date not null unique,
  version text not null,
  seed_prompt text not null default '"_____ gündeme düştü."',
  created_at timestamptz not null default now()
);

-- 2) patch notes items
create table if not exists public.patch_notes_items (
  id uuid primary key default gen_random_uuid(),
  day_id uuid not null references public.days(id) on delete cascade,
  key text not null,
  value text not null,
  order_index int not null default 0,
  created_at timestamptz not null default now()
);

-- 3) absurd votes (0-100)
create table if not exists public.absurd_votes (
  id uuid primary key default gen_random_uuid(),
  day_id uuid not null references public.days(id) on delete cascade,
  fingerprint text not null,
  value int not null check (value >= 0 and value <= 100),
  created_at timestamptz not null default now(),
  unique(day_id, fingerprint)
);

-- 4) captions
create table if not exists public.captions (
  id uuid primary key default gen_random_uuid(),
  day_id uuid not null references public.days(id) on delete cascade,
  fingerprint text not null,
  text text not null,
  status text not null default 'pending', -- 'pending' | 'approved'
  created_at timestamptz not null default now(),
  constraint captions_text_len check (char_length(text) between 1 and 240)
);

-- 5) caption votes (+1/-1)
create table if not exists public.caption_votes (
  id uuid primary key default gen_random_uuid(),
  caption_id uuid not null references public.captions(id) on delete cascade,
  fingerprint text not null,
  value int not null check (value in (-1, 1)),
  created_at timestamptz not null default now(),
  unique(caption_id, fingerprint)
);

-- 6) caption reports (log only; no auto-hide)
create table if not exists public.caption_reports (
  id uuid primary key default gen_random_uuid(),
  caption_id uuid not null references public.captions(id) on delete cascade,
  fingerprint text not null,
  reason text null,
  created_at timestamptz not null default now(),
  unique(caption_id, fingerprint)
);

-- RLS (starter policies)
alter table public.days enable row level security;
alter table public.patch_notes_items enable row level security;
alter table public.absurd_votes enable row level security;
alter table public.captions enable row level security;
alter table public.caption_votes enable row level security;
alter table public.caption_reports enable row level security;

-- Public read
create policy "days_read" on public.days for select using (true);
create policy "patch_read" on public.patch_notes_items for select using (true);

-- MVP convenience: allow inserting today's record + patch lines from client.
-- You can remove these later and replace with admin-only writes.
-- Allow inserting only today's record from client (prevents creating arbitrary days)
create policy "days_insert" on public.days for insert with check (day_key = current_date);
create policy "patch_insert" on public.patch_notes_items for insert with check (true);

-- NOTE: We intentionally do NOT allow public SELECT on captions/absurd_votes/caption_votes to avoid fingerprint leakage.
-- Use RPCs (security definer) to read public data + aggregates.

-- public insert
create policy "absurd_insert" on public.absurd_votes for insert with check (true);
-- captions created by client should be pending; approve via admin/service role
create policy "captions_insert" on public.captions for insert with check (status = 'pending');
create policy "caption_votes_insert" on public.caption_votes for insert with check (true);
create policy "caption_reports_insert" on public.caption_reports for insert with check (true);

-- note: for MVP we skip updates/deletes from client. Use service role for moderation/admin.
