// Membaca email dan mengubah nama, email, atau password sebuah akun.
// Setiap pengguna aktif boleh mengubah akunnya sendiri. Admin juga boleh mengubah akun bidan.
// Kunci rahasia hanya dipakai di sini, tidak pernah di web. Supabase mengisinya otomatis.
import { createClient } from 'npm:@supabase/supabase-js@2'

const kunciRahasia = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS')!).default

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const balas = (status: number, isi: Record<string, unknown>) =>
  new Response(JSON.stringify(isi), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

const klien = () =>
  createClient(Deno.env.get('SUPABASE_URL')!, kunciRahasia, { auth: { persistSession: false, autoRefreshToken: false } })

/** Memakai klien terpisah, supaya klien utama tidak ikut berganti menjadi pengguna itu. */
async function passwordBenar(email: string, password: string) {
  const pemeriksa = klien()
  const { error } = await pemeriksa.auth.signInWithPassword({ email, password })
  if (!error) await pemeriksa.auth.signOut({ scope: 'local' })
  return error
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return balas(405, { pesan: 'Metode tidak didukung.' })

  const server = klien()
  const token = req.headers.get('Authorization')?.replace(/^Bearer /, '') ?? ''
  const { data: pemanggil } = await server.auth.getUser(token)
  if (!pemanggil.user) return balas(401, { pesan: 'Sesi tidak berlaku. Masuk ulang.' })

  const isi = await req.json().catch(() => null)
  const id = typeof isi?.id === 'string' ? isi.id : ''
  const sendiri = id === pemanggil.user.id

  const { data: saya } = await server.from('pengguna').select('peran, aktif').eq('id', pemanggil.user.id).maybeSingle()
  const { data: dituju } = await server.from('pengguna').select('nama, peran').eq('id', id).maybeSingle()
  if (!saya?.aktif || !dituju || !(sendiri || (saya.peran === 'admin' && dituju.peran === 'bidan'))) {
    return balas(403, { pesan: 'Anda tidak berhak mengubah akun ini.' })
  }

  const { data: akun } = await server.auth.admin.getUserById(id)
  const emailLama = akun.user?.email
  if (!emailLama) return balas(500, { pesan: 'Akun gagal dibaca. Coba lagi.' })

  // Tanpa isian perubahan: hanya membaca.
  if (isi.nama === undefined && isi.email === undefined && isi.password === undefined) {
    return balas(200, { nama: dituju.nama, email: emailLama })
  }

  const nama = typeof isi.nama === 'string' ? isi.nama.trim() : dituju.nama
  const email = typeof isi.email === 'string' ? isi.email.trim().toLowerCase() : emailLama
  const password = typeof isi.password === 'string' ? isi.password : ''
  if (!nama || !email) return balas(400, { pesan: 'Nama dan email wajib diisi.' })
  if (password && password.length < 8) return balas(400, { pesan: 'Password baru minimal 8 karakter.' })

  const gantiEmail = email !== emailLama
  if (gantiEmail || password) {
    if (sendiri) {
      const salah = await passwordBenar(emailLama, typeof isi.password_lama === 'string' ? isi.password_lama : '')
      if (salah) {
        return balas(400, {
          pesan: salah.status === 429 ? 'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.' : 'Password sekarang salah.',
        })
      }
    }
    const { error } = await server.auth.admin.updateUserById(id, {
      ...(gantiEmail && { email, email_confirm: true }),
      ...(password && { password }),
    })
    if (error) {
      return balas(400, { pesan: error.code === 'email_exists' ? 'Email sudah dipakai.' : 'Akun gagal diubah. Periksa email dan password.' })
    }
  }

  if (nama !== dituju.nama) {
    const { error } = await server.from('pengguna').update({ nama }).eq('id', id)
    if (error) {
      return balas(500, { pesan: gantiEmail || password ? 'Email atau password sudah berubah, tetapi nama gagal disimpan.' : 'Nama gagal disimpan. Coba lagi.' })
    }
  }

  return balas(200, { nama, email })
})
