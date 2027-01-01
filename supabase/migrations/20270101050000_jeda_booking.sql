-- Jeda antar booking bidan yang sama: persiapan selalu, ditambah perjalanan jika
-- salah satu dari dua booking itu homecare. Diatur admin, berlaku untuk semua bidan.
create table pengaturan (
  -- Hanya boleh ada satu baris.
  id boolean primary key default true check (id),
  persiapan_menit int not null default 15 check (persiapan_menit between 0 and 240),
  perjalanan_menit int not null default 30 check (perjalanan_menit between 0 and 240)
);
insert into pengaturan default values;

alter table pengaturan enable row level security;
revoke all on pengaturan from anon, authenticated;
grant select, update on pengaturan to authenticated;
grant all on pengaturan to service_role;

create policy pengguna_baca on pengaturan for select to authenticated
  using ((select private.peran_saya()) is not null);
create policy admin_ubah on pengaturan for update to authenticated
  using ((select private.peran_saya()) = 'admin') with check ((select private.peran_saya()) = 'admin');

-- Sama seperti sebelumnya, ditambah jeda dan pilihan tempat.
create function jam_kosong(p_tanggal date, p_daftar_layanan uuid[], p_homecare boolean) returns setof time
language sql stable security definer set search_path = '' as $$
  with lama as (
    select sum(l.durasi_menit)::int as menit
    from unnest(p_daftar_layanan) as d (id)
    join public.layanan l on l.id = d.id and l.aktif
    where cardinality(p_daftar_layanan) <= 20
    having count(*) > 0 and count(*) = cardinality(p_daftar_layanan)
  ),
  calon as (
    select m.mulai, m.mulai + make_interval(mins => lama.menit) as selesai
    from lama
    cross join generate_series(p_tanggal + time '08:00', p_tanggal + time '19:00', interval '30 minutes') as m (mulai)
    where p_tanggal between (now() at time zone 'Asia/Jakarta')::date and (now() at time zone 'Asia/Jakarta')::date + 30
      and m.mulai > now() at time zone 'Asia/Jakarta'
  ),
  terisi as (
    select b.bidan_id, b.tanggal + b.jam_mulai as mulai,
           b.tanggal + b.jam_mulai + make_interval(mins => sum(i.durasi_menit)::int) as selesai,
           make_interval(mins => a.persiapan_menit
             + case when b.lokasi = 'homecare' or p_homecare then a.perjalanan_menit else 0 end) as jeda
    from public.booking b
    join public.booking_item i on i.booking_id = b.id
    cross join public.pengaturan a
    where b.tanggal = p_tanggal and b.status <> 'batal'
    group by b.id, a.id
  )
  select c.mulai::time
  from calon c
  where exists (
    select 1 from public.pengguna p
    where p.aktif and p.bisa_ditugaskan
      and not exists (
        select 1 from terisi t
        where t.bidan_id = p.id and c.mulai < t.selesai + t.jeda and t.mulai < c.selesai + t.jeda
      )
  )
  order by c.mulai
$$;

revoke execute on function jam_kosong(date, uuid[], boolean) from public;
grant execute on function jam_kosong(date, uuid[], boolean) to anon, authenticated;

-- Bentuk lama tetap ada untuk web yang belum diperbarui, dan dihitung sebagai outlet.
create or replace function jam_kosong(p_tanggal date, p_daftar_layanan uuid[]) returns setof time
language sql stable security invoker set search_path = '' as $$
  select public.jam_kosong(p_tanggal, p_daftar_layanan, false)
$$;
