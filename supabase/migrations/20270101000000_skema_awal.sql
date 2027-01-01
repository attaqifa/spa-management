-- Skema awal Bee Baby Spa. Semua uang dalam rupiah bulat.

create type peran as enum ('admin', 'bidan');
create type lokasi_booking as enum ('outlet', 'homecare');
create type status_booking as enum ('dipesan', 'selesai', 'batal');
create type status_bayar as enum ('belum', 'lunas');
create type metode_bayar as enum ('tunai', 'transfer');

create table pengguna (
  id uuid primary key references auth.users (id),
  nama text not null check (btrim(nama) <> ''),
  peran peran not null,
  bisa_ditugaskan boolean not null default false,
  aktif boolean not null default true
);

create table pelanggan (
  id uuid primary key default gen_random_uuid(),
  nama_ortu text not null check (btrim(nama_ortu) <> ''),
  no_wa text not null check (no_wa ~ '^62[0-9]{7,14}$'),
  alamat text not null default ''
);

create table anak (
  id uuid primary key default gen_random_uuid(),
  pelanggan_id uuid not null references pelanggan (id) on delete cascade,
  nama text not null check (btrim(nama) <> ''),
  tanggal_lahir date,
  umur_perkiraan_bulan int check (umur_perkiraan_bulan >= 0),
  umur_dicatat_pada date,
  check (tanggal_lahir is not null or umur_perkiraan_bulan is not null),
  check ((umur_perkiraan_bulan is null) = (umur_dicatat_pada is null))
);

create table layanan (
  id uuid primary key default gen_random_uuid(),
  nama text not null check (btrim(nama) <> ''),
  harga int not null check (harga >= 0),
  durasi_menit int not null check (durasi_menit > 0),
  aktif boolean not null default true
);

create table booking (
  id uuid primary key default gen_random_uuid(),
  pelanggan_id uuid not null references pelanggan (id),
  bidan_id uuid not null references pengguna (id),
  tanggal date not null,
  jam_mulai time not null check (jam_mulai between '08:00' and '19:00'),
  lokasi lokasi_booking not null,
  alamat_kunjungan text not null default '',
  status status_booking not null default 'dipesan',
  biaya_transport int not null default 0 check (biaya_transport >= 0),
  potongan int not null default 0 check (potongan >= 0),
  status_bayar status_bayar not null default 'belum',
  metode_bayar metode_bayar,
  tanggal_bayar date,
  catatan text not null default '',
  check (lokasi = 'homecare' or biaya_transport = 0),
  check (
    (status_bayar = 'lunas' and metode_bayar is not null and tanggal_bayar is not null)
    or (status_bayar = 'belum' and metode_bayar is null and tanggal_bayar is null)
  )
);

create table booking_item (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references booking (id) on delete cascade,
  anak_id uuid not null references anak (id),
  layanan_id uuid not null references layanan (id),
  nama_layanan text not null,
  harga int not null check (harga >= 0),
  durasi_menit int not null check (durasi_menit > 0)
);

create index on anak (pelanggan_id);
create index on booking (tanggal);
create index on booking (bidan_id, tanggal);
create index on booking (pelanggan_id);
create index on booking (tanggal_bayar);
create index on booking_item (booking_id);
create index on booking_item (anak_id);
create index on booking_item (layanan_id);

-- Fungsi pemeriksa peran. Ada di skema yang tidak dibuka lewat API, dan
-- security definer supaya kebijakan tidak memanggil dirinya sendiri.
create schema private;

create function private.peran_saya() returns public.peran
language sql stable security definer set search_path = '' as $$
  select p.peran from public.pengguna p where p.id = (select auth.uid()) and p.aktif
$$;

grant usage on schema private to authenticated;
revoke execute on all functions in schema private from public;
grant execute on function private.peran_saya() to authenticated;

alter table pengguna enable row level security;
alter table pelanggan enable row level security;
alter table anak enable row level security;
alter table layanan enable row level security;
alter table booking enable row level security;
alter table booking_item enable row level security;

revoke all on pengguna, pelanggan, anak, layanan, booking, booking_item from anon;
grant select, insert, update, delete on pengguna, pelanggan, anak, layanan, booking, booking_item to authenticated;
grant all on pengguna, pelanggan, anak, layanan, booking, booking_item to service_role;

-- Admin: semua.
create policy admin_semua on pengguna for all to authenticated
  using ((select private.peran_saya()) = 'admin') with check ((select private.peran_saya()) = 'admin');
create policy admin_semua on pelanggan for all to authenticated
  using ((select private.peran_saya()) = 'admin') with check ((select private.peran_saya()) = 'admin');
create policy admin_semua on anak for all to authenticated
  using ((select private.peran_saya()) = 'admin') with check ((select private.peran_saya()) = 'admin');
create policy admin_semua on layanan for all to authenticated
  using ((select private.peran_saya()) = 'admin') with check ((select private.peran_saya()) = 'admin');
create policy admin_semua on booking for all to authenticated
  using ((select private.peran_saya()) = 'admin') with check ((select private.peran_saya()) = 'admin');
create policy admin_semua on booking_item for all to authenticated
  using ((select private.peran_saya()) = 'admin') with check ((select private.peran_saya()) = 'admin');

-- Setiap pengguna boleh membaca barisnya sendiri (juga saat nonaktif, agar web bisa memberi tahu).
create policy diri_sendiri on pengguna for select to authenticated
  using (id = (select auth.uid()));

-- Bidan: hanya membaca yang terkait booking miliknya. Tidak ada kebijakan tulis.
create policy bidan_baca on booking for select to authenticated
  using ((select private.peran_saya()) = 'bidan' and bidan_id = (select auth.uid()));

create policy bidan_baca on booking_item for select to authenticated
  using (
    (select private.peran_saya()) = 'bidan'
    and exists (select 1 from booking b where b.id = booking_id and b.bidan_id = (select auth.uid()))
  );

create policy bidan_baca on pelanggan for select to authenticated
  using (
    (select private.peran_saya()) = 'bidan'
    and exists (select 1 from booking b where b.pelanggan_id = pelanggan.id and b.bidan_id = (select auth.uid()))
  );

create policy bidan_baca on anak for select to authenticated
  using (
    (select private.peran_saya()) = 'bidan'
    and exists (select 1 from booking b where b.pelanggan_id = anak.pelanggan_id and b.bidan_id = (select auth.uid()))
  );

-- Satu-satunya jalan bidan mengubah data. Admin juga boleh memakainya.
create function tandai_status(p_booking uuid, p_status status_booking) returns void
language plpgsql security definer set search_path = '' as $$
declare
  saya public.peran := private.peran_saya();
begin
  if saya is null then
    raise exception 'tidak berhak' using errcode = '42501';
  end if;
  if p_status is null or p_status not in ('selesai', 'batal') then
    raise exception 'status tidak valid' using errcode = '22023';
  end if;

  update public.booking set status = p_status
  where id = p_booking
    and status = 'dipesan'
    and (saya = 'admin' or bidan_id = (select auth.uid()));

  if not found then
    raise exception 'booking tidak bisa diubah' using errcode = '42501';
  end if;
end
$$;

create function catat_pembayaran(p_booking uuid, p_metode metode_bayar) returns void
language plpgsql security definer set search_path = '' as $$
declare
  saya public.peran := private.peran_saya();
begin
  if saya is null then
    raise exception 'tidak berhak' using errcode = '42501';
  end if;

  update public.booking
  set status_bayar = 'lunas',
      metode_bayar = p_metode,
      tanggal_bayar = (now() at time zone 'Asia/Jakarta')::date
  where id = p_booking
    and status_bayar = 'belum'
    and status <> 'batal'
    and (saya = 'admin' or bidan_id = (select auth.uid()));

  if not found then
    raise exception 'pembayaran tidak bisa dicatat' using errcode = '42501';
  end if;
end
$$;

revoke execute on function tandai_status(uuid, status_booking) from public, anon;
revoke execute on function catat_pembayaran(uuid, metode_bayar) from public, anon;
grant execute on function tandai_status(uuid, status_booking) to authenticated;
grant execute on function catat_pembayaran(uuid, metode_bayar) to authenticated;
