-- Bidan boleh mengurungkan "selesai" yang salah ketuk selama 10 menit. Setelah itu hanya admin.
alter table booking add column selesai_pada timestamptz;

-- Diisi database, supaya waktunya sama dari jalur mana pun statusnya diubah.
create function private.catat_waktu_selesai() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.selesai_pada := case when new.status = 'selesai' then now() end;
  return new;
end
$$;
revoke execute on function private.catat_waktu_selesai() from public;

create trigger status_berganti before update of status on booking
  for each row when (old.status is distinct from new.status)
  execute function private.catat_waktu_selesai();

create function urungkan_selesai(p_booking uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  saya public.peran := private.peran_saya();
begin
  if saya is null then
    raise exception 'tidak berhak' using errcode = '42501';
  end if;

  update public.booking set status = 'dipesan'
  where id = p_booking
    and status = 'selesai'
    and (saya = 'admin' or (bidan_id = (select auth.uid()) and selesai_pada > now() - interval '10 minutes'));

  if not found then
    raise exception 'selesai tidak bisa diurungkan' using errcode = '42501';
  end if;
end
$$;

revoke execute on function urungkan_selesai(uuid) from public, anon;
grant execute on function urungkan_selesai(uuid) to authenticated;
