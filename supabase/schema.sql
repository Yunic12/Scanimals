-- Scanimals backend schema for Supabase (Postgres). Run in the Supabase SQL editor.
-- Gives you: real accounts (Supabase Auth, hashed passwords), per-user data, and a safe public lookup for QR scans.

create table public.owners (
  id uuid primary key references auth.users on delete cascade,
  name text not null,
  age int, birthday date, sex text,
  phone text, share_phone boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.pets (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.owners on delete cascade,
  name text not null, species text not null, breed text, allergy text,
  chip text not null unique,            -- microchip or SCN- tag id, encoded in the QR link
  photo_path text,                      -- path in a Storage bucket called "pet-photos"
  lost boolean not null default false, lost_since timestamptz,
  created_at timestamptz not null default now()
);

create table public.health_records (
  id uuid primary key default gen_random_uuid(),
  pet_id uuid not null references public.pets on delete cascade,
  name text not null, given date not null, due date not null,
  check (due >= given)
);

create table public.weights (
  id uuid primary key default gen_random_uuid(),
  pet_id uuid not null references public.pets on delete cascade,
  on_date date not null, kg numeric(5,1) not null check (kg > 0 and kg <= 120)
);

create table public.sightings (
  id uuid primary key default gen_random_uuid(),
  pet_id uuid not null references public.pets on delete cascade,
  lat double precision, lng double precision, note text,
  created_at timestamptz not null default now()
);

alter table public.owners enable row level security;
alter table public.pets enable row level security;
alter table public.health_records enable row level security;
alter table public.weights enable row level security;
alter table public.sightings enable row level security;

create policy "owner reads own profile" on public.owners for select using (auth.uid() = id);
create policy "owner writes own profile" on public.owners for all using (auth.uid() = id) with check (auth.uid() = id);
create policy "owner manages own pets" on public.pets for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
create policy "owner manages health records" on public.health_records for all
  using (exists (select 1 from public.pets p where p.id = pet_id and p.owner_id = auth.uid()))
  with check (exists (select 1 from public.pets p where p.id = pet_id and p.owner_id = auth.uid()));
create policy "owner manages weights" on public.weights for all
  using (exists (select 1 from public.pets p where p.id = pet_id and p.owner_id = auth.uid()))
  with check (exists (select 1 from public.pets p where p.id = pet_id and p.owner_id = auth.uid()));
-- Anyone (even logged out) may report a sighting, but only for a pet currently marked lost.
create policy "anyone reports sightings of lost pets" on public.sightings for insert
  with check (exists (select 1 from public.pets p where p.id = pet_id and p.lost));
create policy "owner reads sightings" on public.sightings for select
  using (exists (select 1 from public.pets p where p.id = pet_id and p.owner_id = auth.uid()));

-- What a stranger scanning the QR may see. Exposes only safe fields; the phone number only if the owner opted in.
drop function if exists public.get_public_pet(text);
create function public.get_public_pet(p_chip text)
returns table (pet_id uuid, name text, species text, breed text, allergy text, lost boolean,
               photo_path text, owner_first_name text, phone text, vaccinated boolean)
language sql security definer set search_path = public as $$
  select p.id, p.name, p.species, p.breed, p.allergy, p.lost, p.photo_path,
         split_part(o.name, ' ', 1),
         case when o.share_phone then o.phone end,
         (exists (select 1 from public.health_records h where h.pet_id = p.id)
          and not exists (select 1 from public.health_records h where h.pet_id = p.id and h.due < current_date))
  from public.pets p join public.owners o on o.id = p.owner_id
  where p.chip = p_chip;
$$;
grant execute on function public.get_public_pet(text) to anon, authenticated;

-- Pet photos: public bucket (the finder page needs to show them); each owner may only write inside their own folder.
insert into storage.buckets (id, name, public) values ('pet-photos', 'pet-photos', true) on conflict (id) do nothing;
create policy "anyone views pet photos" on storage.objects for select using (bucket_id = 'pet-photos');
create policy "owners upload own pet photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'pet-photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "owners replace own pet photos" on storage.objects for update to authenticated
  using (bucket_id = 'pet-photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "owners delete own pet photos" on storage.objects for delete to authenticated
  using (bucket_id = 'pet-photos' and (storage.foldername(name))[1] = auth.uid()::text);
