// Build lalu kirim web ke Cloudflare: npm run deploy
// Hanya memeriksa dan membuild, tanpa mengirim: npm run deploy -- --dry-run
import { execSync } from 'node:child_process'
import { loadEnv } from 'vite'
import { normalkanWa } from '../src/util.ts'

const env = loadEnv('production', process.cwd(), 'VITE_')
const url = env.VITE_SUPABASE_URL ?? ''
const key = env.VITE_SUPABASE_PUBLISHABLE_KEY ?? ''

// Tanpa pemeriksaan ini, .env.local (database di komputer sendiri) bisa ikut terkirim.
const salah = !/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url)
  ? `VITE_SUPABASE_URL bukan alamat Supabase online: ${url || '(kosong)'}`
  : !key.startsWith('sb_publishable_')
    ? 'VITE_SUPABASE_PUBLISHABLE_KEY harus diawali sb_publishable_. Jangan pernah memakai kunci sb_secret_ di web.'
    : !normalkanWa(env.VITE_NO_WA_ADMIN ?? '')
      ? 'VITE_NO_WA_ADMIN belum diisi nomor WhatsApp admin yang benar, misalnya 0812xxxxxxxx.'
      : null
if (salah) {
  console.error(`${salah}\nIsi .env.production.local, lihat docs/deploy.md.`)
  process.exit(1)
}

console.log(`Database: ${url}`)
const jalankan = (perintah) => execSync(perintah, { stdio: 'inherit' })
jalankan('npm run build')
if (process.argv.includes('--dry-run')) console.log('Pemeriksaan selesai, tidak ada yang dikirim.')
// --branch main = versi utama, dari cabang Git mana pun perintah ini dijalankan.
else jalankan('npx wrangler pages deploy --branch main --commit-dirty=true')
