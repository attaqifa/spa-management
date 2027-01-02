-- Satu bidan tidak bisa punya dua booking di waktu yang sama. Jeda yang kurang tetap boleh.
--
-- Diperiksa di akhir transaksi, setelah semua item tersimpan, dan hanya saat jadwalnya
-- berubah. Booking lama yang terlanjur bentrok jadi tetap bisa diselesaikan, dibayar,
-- dan diubah catatannya.
create function private.tolak_bentrok() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid;
  v public.booking;
  v_mulai int;
  v_lama int;
  v_lawan record;
begin
  if tg_table_name = 'booking' then
    v_id := new.id;
  else
    v_id := new.booking_id;
  end if;

  select * into v from public.booking where id = v_id;
  if not found or v.status = 'batal' then
    return null;
  end if;

  -- Dua admin yang menyimpan bersamaan diperiksa bergantian.
  perform pg_advisory_xact_lock(hashtextextended(v.bidan_id::text || v.tanggal::text, 0));

  v_mulai := extract(epoch from v.jam_mulai) / 60;
  select coalesce(sum(durasi_menit), 0) into v_lama from public.booking_item where booking_id = v_id;

  select p.nama_ortu, j.mulai, j.mulai + j.lama as akhir into v_lawan
  from (
    select b.pelanggan_id,
      (extract(epoch from b.jam_mulai) / 60)::int as mulai,
      (select coalesce(sum(i.durasi_menit), 0)::int from public.booking_item i where i.booking_id = b.id) as lama
    from public.booking b
    where b.bidan_id = v.bidan_id and b.tanggal = v.tanggal and b.id <> v_id and b.status <> 'batal'
  ) j
  join public.pelanggan p on p.id = j.pelanggan_id
  -- Selesai tepat saat yang berikutnya mulai tidak dianggap bentrok.
  where v_mulai < j.mulai + j.lama and j.mulai < v_mulai + v_lama
  order by j.mulai
  limit 1;

  if found then
    raise exception 'Jadwal bentrok dengan % (%–%). Ganti jam atau bidan.', v_lawan.nama_ortu,
      to_char(make_interval(mins => v_lawan.mulai), 'HH24:MI'), to_char(make_interval(mins => v_lawan.akhir), 'HH24:MI');
  end if;
  return null;
end
$$;
revoke execute on function private.tolak_bentrok() from public;

create constraint trigger booking_baru_bentrok after insert on booking
  deferrable initially deferred for each row execute function private.tolak_bentrok();

create constraint trigger jadwal_bentrok after update on booking
  deferrable initially deferred for each row
  when (
    old.bidan_id is distinct from new.bidan_id
    or old.tanggal is distinct from new.tanggal
    or old.jam_mulai is distinct from new.jam_mulai
    or (old.status = 'batal' and new.status <> 'batal')
  )
  execute function private.tolak_bentrok();

create constraint trigger item_baru_bentrok after insert on booking_item
  deferrable initially deferred for each row execute function private.tolak_bentrok();

create constraint trigger item_bentrok after update on booking_item
  deferrable initially deferred for each row
  when (new.durasi_menit > old.durasi_menit)
  execute function private.tolak_bentrok();
