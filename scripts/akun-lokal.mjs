// Membuat akun contoh di Supabase LOKAL untuk mencoba aplikasi: npm run akun:lokal
// Password di bawah hanya untuk database lokal. Jangan dipakai di proyek online.
import assert from 'node:assert/strict'
import { execSync } from 'node:child_process'
import { createClient } from '@supabase/supabase-js'

const env = Object.fromEntries(
  execSync('npx supabase status -o env', { encoding: 'utf8' })
    .split('\n')
    .map((b) => b.match(/^(\w+)="?(.*?)"?\r?$/))
    .filter(Boolean)
    .map((m) => [m[1], m[2]]),
)
assert.match(env.API_URL, /^http:\/\/(127\.0\.0\.1|localhost):/, 'hanya untuk Supabase lokal')
const server = createClient(env.API_URL, env.SERVICE_ROLE_KEY, { auth: { persistSession: false } })

const akun = [
  { email: 'admin@bee.test', password: 'lokal-admin-123', nama: 'Admin Contoh', peran: 'admin' },
  { email: 'bidan@bee.test', password: 'lokal-bidan-123', nama: 'Bidan Contoh', peran: 'bidan' },
]

for (const { email, password, nama, peran } of akun) {
  const { data, error } = await server.auth.admin.createUser({ email, password, email_confirm: true })
  if (error?.code === 'email_exists') {
    console.log(`${email} sudah ada`)
    continue
  }
  if (error) throw error
  const hasil = await server.from('pengguna').insert({ id: data.user.id, nama, peran, bisa_ditugaskan: peran === 'bidan' })
  if (hasil.error) throw hasil.error
  console.log(`${email} dibuat`)
}
