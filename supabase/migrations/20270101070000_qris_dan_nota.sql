-- Pembayaran QRIS, tujuan transfer, dan nota.
alter type metode_bayar add value if not exists 'qris';

-- Nomor nota: pendek, berurutan, dan tidak pernah berubah walau pembayarannya dikoreksi.
alter table booking add column nomor bigint generated always as identity unique;

-- Dibaca semua pengguna karena bidan ikut menagih, diubah admin saja (kebijakan yang sudah ada).
alter table pengaturan
  -- Isi QRIS statis dari BNI Merchant, bukan gambarnya. Nominal ditambahkan di web.
  add column qris text not null default '' check (qris = '' or (qris like '000201%' and length(qris) <= 512)),
  add column bank text not null default '' check (length(bank) <= 40),
  add column no_rekening text not null default '' check (no_rekening ~ '^[0-9]{0,20}$'),
  add column nama_rekening text not null default '' check (length(nama_rekening) <= 80),
  add column kepala_nota text not null default '' check (length(kepala_nota) <= 200),
  add constraint rekening_lengkap check (
    (bank = '' and no_rekening = '' and nama_rekening = '')
    or (btrim(bank) <> '' and no_rekening <> '' and btrim(nama_rekening) <> '')
  );
