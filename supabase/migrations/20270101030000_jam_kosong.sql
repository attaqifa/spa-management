-- Untuk halaman publik /jam-kosong. Pengunjung tanpa login tetap tidak bisa
-- membaca tabel apa pun. Dua fungsi ini hanya mengembalikan nama layanan dan
-- jam yang masih kosong, tanpa data pelanggan, bidan, atau harga.

create function layanan_publik()
returns table (id uuid, nama text, kategori text, durasi_menit int)
language sql stable security definer set search_path = '' as $$
  select l.id, l.nama, l.kategori, l.durasi_menit
  from public.layanan l
  where l.aktif
  order by l.nama
$$;

-- Jam mulai per 30 menit (08.00 sampai 19.00) saat minimal satu bidan bebas
-- selama durasi layanan. Hanya untuk hari ini sampai 30 hari ke depan.
-- Aturannya sama dengan peringatan bentrok: booking batal tidak dihitung, dan
-- mulai tepat saat booking lain selesai tidak dianggap bentrok.
create function jam_kosong(p_tanggal date, p_layanan uuid) returns setof time
language sql stable security definer set search_path = '' as $$
  with calon as (
    select m.mulai, m.mulai + make_interval(mins => l.durasi_menit) as selesai
    from public.layanan l
    cross join generate_series(p_tanggal + time '08:00', p_tanggal + time '19:00', interval '30 minutes') as m (mulai)
    where l.id = p_layanan
      and l.aktif
      and p_tanggal between (now() at time zone 'Asia/Jakarta')::date and (now() at time zone 'Asia/Jakarta')::date + 30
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

revoke execute on function layanan_publik() from public;
revoke execute on function jam_kosong(date, uuid) from public;
grant execute on function layanan_publik() to anon, authenticated;
grant execute on function jam_kosong(date, uuid) to anon, authenticated;
