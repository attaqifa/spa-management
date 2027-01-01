-- Hanya akun bidan yang bisa ditugaskan. Booking lama yang dipegang admin tidak diubah.
update pengguna set bisa_ditugaskan = false where peran <> 'bidan' and bisa_ditugaskan;

alter table pengguna add constraint pengguna_hanya_bidan_ditugaskan
  check (peran = 'bidan' or not bisa_ditugaskan);
