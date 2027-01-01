-- Kapan pengingat WhatsApp terakhir dibuka dari aplikasi. Bukan bukti terkirim:
-- aplikasi tidak bisa tahu apa yang terjadi di WhatsApp.
alter table booking add column diingatkan_pada timestamptz;

-- Dipakai admin dan bidan, sama seperti tandai_status.
create function catat_pengingat(p_booking uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  saya public.peran := private.peran_saya();
begin
  if saya is null then
    raise exception 'tidak berhak' using errcode = '42501';
  end if;

  update public.booking set diingatkan_pada = now()
  where id = p_booking
    and status = 'dipesan'
    and (saya = 'admin' or bidan_id = (select auth.uid()));

  if not found then
    raise exception 'pengingat tidak bisa dicatat' using errcode = '42501';
  end if;
end
$$;

revoke execute on function catat_pengingat(uuid) from public, anon;
grant execute on function catat_pengingat(uuid) to authenticated;

-- Jadwalnya berganti, jadi pengingat yang lama sudah tidak berlaku.
create function private.hapus_jejak_pengingat() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.diingatkan_pada := null;
  return new;
end
$$;
revoke execute on function private.hapus_jejak_pengingat() from public;

create trigger jadwal_berganti before update of tanggal, jam_mulai on booking
  for each row when (old.tanggal is distinct from new.tanggal or old.jam_mulai is distinct from new.jam_mulai)
  execute function private.hapus_jejak_pengingat();
