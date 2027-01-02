-- Nomor WhatsApp hanya untuk admin. Bidan tidak boleh melihatnya dan tidak mengirim
-- pesan ke pelanggan dari aplikasi.

-- Hak per kolom tidak bisa membedakan admin dan bidan (keduanya `authenticated`), jadi
-- bidan tidak lagi membaca tabel pelanggan. Gantinya view ini: nomornya kosong untuk bidan.
-- View berjalan dengan hak pemiliknya, sehingga batas barisnya ada di `where`.
drop policy bidan_baca on pelanggan;

create view ortu with (security_barrier) as
  select p.id, p.nama_ortu,
    case when (select private.peran_saya()) = 'admin' then p.no_wa end as no_wa
  from pelanggan p
  where (select private.peran_saya()) = 'admin'
    or (
      (select private.peran_saya()) = 'bidan'
      and exists (select 1 from booking b where b.pelanggan_id = p.id and b.bidan_id = (select auth.uid()))
    );

-- View sederhana bisa ditulisi, jadi hanya baca yang diberikan.
revoke all on ortu from anon, authenticated;
grant select on ortu to authenticated, service_role;

-- Pengingat ikut menjadi urusan admin.
create or replace function catat_pengingat(p_booking uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if private.peran_saya() is distinct from 'admin' then
    raise exception 'tidak berhak' using errcode = '42501';
  end if;

  update public.booking set diingatkan_pada = now()
  where id = p_booking and status = 'dipesan';

  if not found then
    raise exception 'pengingat tidak bisa dicatat' using errcode = '42501';
  end if;
end
$$;
