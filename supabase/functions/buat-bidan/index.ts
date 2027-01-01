// Membuat akun bidan. Hanya admin aktif yang boleh memanggil.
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

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return balas(405, { pesan: 'Metode tidak didukung.' })

  const server = createClient(Deno.env.get('SUPABASE_URL')!, kunciRahasia, {
    auth: { persistSession: false, autoRefreshToken: false },
  })

  const token = req.headers.get('Authorization')?.replace(/^Bearer /, '') ?? ''
  const { data: pemanggil } = await server.auth.getUser(token)
  if (!pemanggil.user) return balas(401, { pesan: 'Sesi tidak berlaku. Masuk ulang.' })

  const { data: saya } = await server.from('pengguna').select('peran, aktif').eq('id', pemanggil.user.id).maybeSingle()
  if (saya?.peran !== 'admin' || !saya.aktif) return balas(403, { pesan: 'Hanya admin yang boleh membuat akun.' })

  const isi = await req.json().catch(() => null)
  const nama = typeof isi?.nama === 'string' ? isi.nama.trim() : ''
  const email = typeof isi?.email === 'string' ? isi.email.trim() : ''
  const password = typeof isi?.password === 'string' ? isi.password : ''
  if (!nama || !email || password.length < 8) {
    return balas(400, { pesan: 'Nama, email, dan password (minimal 8 karakter) wajib diisi.' })
  }

  const { data: baru, error } = await server.auth.admin.createUser({ email, password, email_confirm: true })
  if (error) {
    return balas(400, { pesan: error.code === 'email_exists' ? 'Email sudah dipakai.' : 'Akun gagal dibuat. Periksa email dan password.' })
  }

  const { error: gagal } = await server
    .from('pengguna')
    .insert({ id: baru.user.id, nama, peran: 'bidan', bisa_ditugaskan: true })
  if (gagal) {
    // Jangan tinggalkan akun login tanpa data pengguna.
    await server.auth.admin.deleteUser(baru.user.id)
    return balas(500, { pesan: 'Akun gagal dibuat. Coba lagi.' })
  }

  return balas(200, { id: baru.user.id })
})
