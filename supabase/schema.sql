-- The Cutbox: Skema PostgreSQL untuk Supabase (3 Cabang Barbershop)
-- Jalankan file ini di Supabase SQL Editor, lalu lanjutkan dengan supabase/seed.sql.

create extension if not exists pgcrypto;

create table if not exists public.branches (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  address text not null default '',
  phone text not null default '',
  printer_mode text not null default 'preview' check (printer_mode in ('rawbt', 'browser', 'preview')),
  printer_width text not null default '58mm' check (printer_width in ('58mm', '80mm')),
  receipt_footer text not null default 'Terima kasih sudah cukur di The Cutbox.',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.barbers (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references public.branches(id) on delete cascade,
  name text not null,
  pin_code text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  default_price integer not null check (default_price >= 0),
  duration_minutes integer not null default 30 check (duration_minutes > 0),
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.branch_service_prices (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references public.branches(id) on delete cascade,
  service_id uuid not null references public.services(id) on delete cascade,
  price integer not null check (price >= 0),
  unique (branch_id, service_id)
);

create table if not exists public.queue_tickets (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references public.branches(id) on delete cascade,
  service_date date not null default (timezone('Asia/Jakarta', now()))::date,
  daily_seq integer not null check (daily_seq > 0),
  ticket_code text not null,
  customer_name text not null default '',
  requested_barber_id uuid references public.barbers(id) on delete set null,
  assigned_barber_id uuid references public.barbers(id) on delete set null,
  status text not null default 'waiting' check (status in ('waiting', 'in_progress', 'completed', 'cancelled')),
  source text not null default 'kiosk' check (source in ('kiosk', 'barber_walkin')),
  cancel_reason text,
  cancelled_by_barber_id uuid references public.barbers(id) on delete set null,
  created_at timestamptz not null default now(),
  started_at timestamptz,
  completed_at timestamptz,
  unique (branch_id, service_date, daily_seq)
);

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references public.branches(id) on delete cascade,
  ticket_id uuid references public.queue_tickets(id) on delete set null,
  barber_id uuid not null references public.barbers(id) on delete restrict,
  payment_method text not null check (payment_method in ('cash', 'qris')),
  qris_reference text not null default '',
  total_amount integer not null check (total_amount >= 0),
  items jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.shift_closings (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references public.branches(id) on delete cascade,
  barber_id uuid not null references public.barbers(id) on delete restrict,
  closing_date date not null default (timezone('Asia/Jakarta', now()))::date,
  expected_cash integer not null default 0,
  actual_cash integer not null check (actual_cash >= 0),
  variance integer generated always as (actual_cash - expected_cash) stored,
  expected_qris integer not null default 0,
  reported_qris integer not null default 0,
  notes text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references public.branches(id) on delete cascade,
  barber_id uuid references public.barbers(id) on delete set null,
  action_type text not null,
  ticket_code text,
  reason text not null default '',
  meta jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_queue_tickets_branch_date on public.queue_tickets(branch_id, service_date, status);
create index if not exists idx_transactions_branch_created on public.transactions(branch_id, created_at desc);
create index if not exists idx_shift_closings_branch_date on public.shift_closings(branch_id, closing_date desc);
create index if not exists idx_audit_logs_branch_created on public.audit_logs(branch_id, created_at desc);

-- Fungsi atomik untuk mencegah nomor antrian kembar saat dua perangkat tap bersamaan.
create or replace function public.create_next_queue_ticket(
  p_branch_id uuid,
  p_customer_name text default '',
  p_requested_barber_id uuid default null,
  p_source text default 'kiosk'
)
returns public.queue_tickets
language plpgsql
security definer
set search_path = public
as $$
declare
  v_today date := (timezone('Asia/Jakarta', now()))::date;
  v_branch_code text;
  v_next_seq integer;
  v_ticket_code text;
  v_row public.queue_tickets;
begin
  select code into v_branch_code from public.branches where id = p_branch_id;
  if v_branch_code is null then
    raise exception 'Cabang tidak ditemukan';
  end if;

  perform pg_advisory_xact_lock(hashtext(p_branch_id::text || ':' || v_today::text));

  select coalesce(max(daily_seq), 0) + 1
  into v_next_seq
  from public.queue_tickets
  where branch_id = p_branch_id and service_date = v_today;

  v_ticket_code := v_branch_code || '-' || lpad(v_next_seq::text, 3, '0');

  insert into public.queue_tickets (
    branch_id,
    service_date,
    daily_seq,
    ticket_code,
    customer_name,
    requested_barber_id,
    status,
    source
  )
  values (
    p_branch_id,
    v_today,
    v_next_seq,
    v_ticket_code,
    coalesce(trim(p_customer_name), ''),
    p_requested_barber_id,
    'waiting',
    coalesce(p_source, 'kiosk')
  )
  returning * into v_row;

  return v_row;
end;
$$;

-- Realtime agar Kiosk, Mode Kapster, dan Dashboard Owner sinkron otomatis.
alter publication supabase_realtime add table public.branches;
alter publication supabase_realtime add table public.barbers;
alter publication supabase_realtime add table public.services;
alter publication supabase_realtime add table public.branch_service_prices;
alter publication supabase_realtime add table public.queue_tickets;
alter publication supabase_realtime add table public.transactions;
alter publication supabase_realtime add table public.shift_closings;
alter publication supabase_realtime add table public.audit_logs;

-- Kebijakan RLS dasar untuk operasional tablet kiosk & POS tanpa login email per tablet.
-- Untuk produksi skala lanjut, batasi policy dengan Supabase Auth + custom role claims.
alter table public.branches enable row level security;
alter table public.barbers enable row level security;
alter table public.services enable row level security;
alter table public.branch_service_prices enable row level security;
alter table public.queue_tickets enable row level security;
alter table public.transactions enable row level security;
alter table public.shift_closings enable row level security;
alter table public.audit_logs enable row level security;

create policy "cutbox_branches_all" on public.branches for all to anon, authenticated using (true) with check (true);
create policy "cutbox_barbers_all" on public.barbers for all to anon, authenticated using (true) with check (true);
create policy "cutbox_services_all" on public.services for all to anon, authenticated using (true) with check (true);
create policy "cutbox_branch_prices_all" on public.branch_service_prices for all to anon, authenticated using (true) with check (true);
create policy "cutbox_tickets_all" on public.queue_tickets for all to anon, authenticated using (true) with check (true);
create policy "cutbox_transactions_all" on public.transactions for all to anon, authenticated using (true) with check (true);
create policy "cutbox_closings_all" on public.shift_closings for all to anon, authenticated using (true) with check (true);
create policy "cutbox_audit_all" on public.audit_logs for all to anon, authenticated using (true) with check (true);

create table if not exists public.app_settings (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);

alter table public.app_settings enable row level security;
create policy "cutbox_app_settings_all" on public.app_settings for all to anon, authenticated using (true) with check (true);
