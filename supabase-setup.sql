-- Run this AFTER the original SasaOverlay SQL setup.
alter table public.rooms add column if not exists public_overlay boolean not null default true;
create or replace function public.is_public_overlay_room(p_room_id uuid)
returns boolean language sql stable security definer set search_path = ''
as $$ select exists(select 1 from public.rooms r where r.id=p_room_id and r.public_overlay=true); $$;
drop policy if exists "Public OBS can read overlay items" on public.overlay_items;
create policy "Public OBS can read overlay items" on public.overlay_items
for select to anon, authenticated using (public.is_public_overlay_room(room_id));
-- OBS can read displayed overlay rows without signing in. Keep private information out of payload.
