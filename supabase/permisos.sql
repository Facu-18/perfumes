create table public.perfume_admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.perfume_admins enable row level security;
revoke all on public.perfume_admins from public, anon, authenticated;
grant select on public.perfume_admins to authenticated;
create policy mi_acceso on public.perfume_admins for select to authenticated
  using (user_id = (select auth.uid()));

grant select on public.perfumes to anon, authenticated;
grant insert, update, delete on public.perfumes to authenticated;
grant usage on sequence public.perfumes_id_seq, public.perfumes_position_seq to authenticated;
create policy catalogo on public.perfumes for select to anon, authenticated using (true);
create policy administrar on public.perfumes for all to authenticated
  using (exists (select 1 from public.perfume_admins))
  with check (exists (select 1 from public.perfume_admins));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('perfumes', 'perfumes', true, 5242880, array['image/jpeg','image/png','image/webp']);
create policy subir_fotos_perfumes on storage.objects for insert to authenticated
  with check (bucket_id = 'perfumes' and exists (select 1 from public.perfume_admins));
