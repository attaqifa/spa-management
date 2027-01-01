-- Menyimpan booking beserta item dalam satu transaksi.
-- Nama, harga, dan durasi layanan disalin di sini. Item lama yang layanannya
-- tidak diganti tetap memakai salinan semula.
--
-- p_data: pelanggan_id, bidan_id, tanggal, jam_mulai, lokasi, alamat_kunjungan,
--         biaya_transport, potongan, catatan
-- p_item: [{ id?, anak_id, layanan_id }]
create function simpan_booking(p_id uuid, p_data jsonb, p_item jsonb) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  v_id uuid := p_id;
  v_pelanggan uuid := (p_data ->> 'pelanggan_id')::uuid;
  v_bidan uuid := (p_data ->> 'bidan_id')::uuid;
  v_bidan_lama uuid;
  v_pelanggan_lama uuid;
  v_item jsonb;
  v_item_id uuid;
  v_anak uuid;
  v_layanan uuid;
  v_layanan_lama uuid;
  v_baris public.layanan;
begin
  if private.peran_saya() is distinct from 'admin'::public.peran then
    raise exception 'tidak berhak' using errcode = '42501';
  end if;
  if p_item is null or jsonb_array_length(p_item) = 0 then
    raise exception 'Booking harus punya minimal satu layanan.';
  end if;

  if v_id is not null then
    select bidan_id, pelanggan_id into v_bidan_lama, v_pelanggan_lama
    from public.booking where id = v_id for update;
    if not found then
      raise exception 'Booking tidak ditemukan.';
    end if;
    if v_pelanggan_lama is distinct from v_pelanggan then
      raise exception 'Pelanggan di booking tidak bisa diganti.';
    end if;
  end if;

  if v_bidan is distinct from v_bidan_lama and not exists (
    select 1 from public.pengguna where id = v_bidan and bisa_ditugaskan and aktif
  ) then
    raise exception 'Bidan tidak bisa ditugaskan.';
  end if;

  if v_id is null then
    insert into public.booking
      (pelanggan_id, bidan_id, tanggal, jam_mulai, lokasi, alamat_kunjungan, biaya_transport, potongan, catatan)
    values (
      v_pelanggan, v_bidan, (p_data ->> 'tanggal')::date, (p_data ->> 'jam_mulai')::time,
      (p_data ->> 'lokasi')::public.lokasi_booking, coalesce(p_data ->> 'alamat_kunjungan', ''),
      (p_data ->> 'biaya_transport')::int, (p_data ->> 'potongan')::int, coalesce(p_data ->> 'catatan', '')
    )
    returning id into v_id;
  else
    update public.booking set
      bidan_id = v_bidan,
      tanggal = (p_data ->> 'tanggal')::date,
      jam_mulai = (p_data ->> 'jam_mulai')::time,
      lokasi = (p_data ->> 'lokasi')::public.lokasi_booking,
      alamat_kunjungan = coalesce(p_data ->> 'alamat_kunjungan', ''),
      biaya_transport = (p_data ->> 'biaya_transport')::int,
      potongan = (p_data ->> 'potongan')::int,
      catatan = coalesce(p_data ->> 'catatan', '')
    where id = v_id;

    delete from public.booking_item
    where booking_id = v_id
      and id not in (
        select (e ->> 'id')::uuid from jsonb_array_elements(p_item) e where e ->> 'id' is not null
      );
  end if;

  for v_item in select * from jsonb_array_elements(p_item) loop
    v_item_id := (v_item ->> 'id')::uuid;
    v_anak := (v_item ->> 'anak_id')::uuid;
    v_layanan := (v_item ->> 'layanan_id')::uuid;

    if not exists (select 1 from public.anak where id = v_anak and pelanggan_id = v_pelanggan) then
      raise exception 'Anak tidak terdaftar pada pelanggan ini.';
    end if;

    v_layanan_lama := null;
    if v_item_id is not null then
      select layanan_id into v_layanan_lama from public.booking_item where id = v_item_id and booking_id = v_id;
      if not found then
        raise exception 'Item booking tidak ditemukan.';
      end if;
    end if;

    if v_layanan_lama = v_layanan then
      update public.booking_item set anak_id = v_anak where id = v_item_id;
      continue;
    end if;

    select * into v_baris from public.layanan where id = v_layanan and aktif;
    if not found then
      raise exception 'Layanan tidak tersedia.';
    end if;

    if v_item_id is null then
      insert into public.booking_item (booking_id, anak_id, layanan_id, nama_layanan, harga, durasi_menit)
      values (v_id, v_anak, v_layanan, v_baris.nama, v_baris.harga, v_baris.durasi_menit);
    else
      update public.booking_item
      set anak_id = v_anak, layanan_id = v_layanan, nama_layanan = v_baris.nama,
          harga = v_baris.harga, durasi_menit = v_baris.durasi_menit
      where id = v_item_id;
    end if;
  end loop;

  if (select potongan from public.booking where id = v_id)
     > (select sum(harga) from public.booking_item where booking_id = v_id) then
    raise exception 'Potongan melebihi harga layanan.';
  end if;

  return v_id;
end
$$;

revoke execute on function simpan_booking(uuid, jsonb, jsonb) from public, anon;
grant execute on function simpan_booking(uuid, jsonb, jsonb) to authenticated;
