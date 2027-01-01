-- Jam kosong untuk beberapa layanan sekaligus: dikerjakan berurutan, jadi
-- lamanya adalah jumlah durasi semua layanan. Aturan lainnya tidak berubah.
-- Kosong jika daftarnya kosong, lebih dari 20, atau ada layanan yang tidak aktif.
create function jam_kosong(p_tanggal date, p_daftar_layanan uuid[]) returns setof time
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
           b.tanggal + b.jam_mulai + make_interval(mins => sum(i.durasi_menit)::int) as selesai
    from public.booking b
    join public.booking_item i on i.booking_id = b.id
    where b.tanggal = p_tanggal and b.status <> 'batal'
    group by b.id
  )
  select c.mulai::time
  from calon c
  where exists (
    select 1 from public.pengguna p
    where p.aktif and p.bisa_ditugaskan
      and not exists (
        select 1 from terisi t
        where t.bidan_id = p.id and c.mulai < t.selesai and t.mulai < c.selesai
      )
  )
  order by c.mulai
$$;

revoke execute on function jam_kosong(date, uuid[]) from public;
grant execute on function jam_kosong(date, uuid[]) to anon, authenticated;

-- Bentuk lama (satu layanan) tetap ada untuk halaman yang sudah terlanjur terbuka
-- atau belum diperbarui, dan kini memakai hitungan yang sama.
create or replace function jam_kosong(p_tanggal date, p_layanan uuid) returns setof time
language sql stable security invoker set search_path = '' as $$
  select public.jam_kosong(p_tanggal, array[p_layanan])
$$;
