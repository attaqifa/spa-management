-- Kategori untuk mengelompokkan layanan di daftar dan di form booking.
-- Teks bebas supaya admin bisa membuat kategori sendiri. Kosong = "Lainnya".
alter table layanan add column kategori text not null default '';

-- Tebakan awal dari nama untuk layanan yang sudah ada. Admin bisa mengubahnya.
update layanan set kategori = case
  when nama ~* '(paket|\+)' then 'Paket'
  when nama ~* '(ibu|hamil|laktasi|nifas|postnatal|prenatal)' then 'Ibu'
  when nama ~* '(baby|bayi|anak|kids)' then 'Bayi'
  else ''
end;
