// Seeds auth users (owner + one per outlet) and demo data into Supabase.
// Idempotent — safe to re-run. Requires VITE_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY in .env.local.
//   node scripts/seed.mjs
import { readFileSync } from 'node:fs'
import { createClient } from '@supabase/supabase-js'

// ── load .env.local ──
const env = {}
try {
  for (const line of readFileSync(new URL('../.env.local', import.meta.url), 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/)
    if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, '')
  }
} catch {
  console.error('Could not read .env.local — create it from .env.example first.')
  process.exit(1)
}
const URL_ = env.VITE_SUPABASE_URL || process.env.VITE_SUPABASE_URL
const SERVICE = env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY
if (!URL_ || !SERVICE) {
  console.error('Missing VITE_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local')
  process.exit(1)
}

const db = createClient(URL_, SERVICE, { auth: { autoRefreshToken: false, persistSession: false } })
const PPP = 158 // pcs per papan

const TEAMS = [
  { name: 'Tim Merah', color: '#C8362A' },
  { name: 'Tim Biru', color: '#2D6CDF' },
]
const OUTLETS = [
  { name: 'TSA Jayamukti', slug: 'jayamukti', team: 'Tim Merah', pin: '1111' },
  { name: 'TSA Karangasih', slug: 'karangasih', team: 'Tim Merah', pin: '2222' },
  { name: 'TSA BSD', slug: 'bsd', team: 'Tim Biru', pin: '3333' },
  { name: 'TSA Sukadami', slug: 'sukadami', team: 'Tim Biru', pin: '4444' },
]
const OWNER = { email: 'owner@tsa.local', pin: '1379', name: 'Afyran (Pemilik)' }

// Exact numbers from the WhatsApp report photo (IMG_4903), Senin 1 Juni 2026.
const REPORTS_0601 = {
  jayamukti: { terjual: 242, sisa: 1230, papan: 7.8, tester: 0, kemarin: 0 },
  karangasih: { terjual: 233, sisa: 746, papan: 4.7, tester: 0, kemarin: 278 },
  bsd: { terjual: 430, sisa: 1440, papan: 9.2, tester: 2, kemarin: 0 },
  sukadami: { terjual: 246, sisa: 0, papan: null, tester: 0, kemarin: 0 },
}
// A little prior history so trend charts have shape.
const REPORTS_0531 = {
  jayamukti: { terjual: 198, sisa: 980, papan: 6.2, tester: 1, kemarin: 50 },
  karangasih: { terjual: 271, sisa: 540, papan: 3.4, tester: 0, kemarin: 120 },
  bsd: { terjual: 388, sisa: 1100, papan: 7.0, tester: 3, kemarin: 0 },
  sukadami: { terjual: 205, sisa: 300, papan: 1.9, tester: 0, kemarin: 40 },
}
const REPORTS_0530 = {
  jayamukti: { terjual: 220, sisa: 760, papan: 4.8, tester: 0, kemarin: 0 },
  karangasih: { terjual: 250, sisa: 690, papan: 4.4, tester: 1, kemarin: 0 },
  bsd: { terjual: 405, sisa: 980, papan: 6.2, tester: 2, kemarin: 0 },
  sukadami: { terjual: 230, sisa: 410, papan: 2.6, tester: 0, kemarin: 0 },
}

async function upsertUser(email, password, meta) {
  // Try create; if exists, find + update password to keep idempotent.
  const { data, error } = await db.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: meta,
  })
  if (!error) return data.user
  // Already registered → locate and reset password.
  let page = 1
  for (;;) {
    const { data: list, error: lerr } = await db.auth.admin.listUsers({ page, perPage: 200 })
    if (lerr) throw lerr
    const found = list.users.find((u) => u.email === email)
    if (found) {
      await db.auth.admin.updateUserById(found.id, { password, email_confirm: true })
      return found
    }
    if (list.users.length < 200) break
    page++
  }
  throw error
}

async function main() {
  console.log('→ Seeding teams + outlets')
  await db.from('teams').upsert(TEAMS, { onConflict: 'name' })
  const { data: teams } = await db.from('teams').select('id,name')
  const teamId = (n) => teams.find((t) => t.name === n)?.id
  await db.from('outlets').upsert(
    OUTLETS.map((o) => ({ name: o.name, slug: o.slug, team_id: teamId(o.team), pcs_per_papan: PPP })),
    { onConflict: 'slug' },
  )
  const { data: outlets } = await db.from('outlets').select('id,slug')
  const outletId = (slug) => outlets.find((o) => o.slug === slug)?.id

  console.log('→ Seeding owner account')
  const owner = await upsertUser(OWNER.email, OWNER.pin, { display_name: OWNER.name })
  await db.from('profiles').upsert({ id: owner.id, role: 'owner', display_name: OWNER.name, outlet_id: null })

  console.log('→ Seeding worker accounts (one per outlet)')
  const workerByOutlet = {}
  for (const o of OUTLETS) {
    const u = await upsertUser(`${o.slug}@tsa.local`, o.pin, { display_name: o.name })
    workerByOutlet[o.slug] = u.id
    await db.from('profiles').upsert({ id: u.id, role: 'worker', display_name: o.name, outlet_id: outletId(o.slug) })
  }

  console.log('→ Seeding reports (clearing seed dates first)')
  const dates = ['2026-05-30', '2026-05-31', '2026-06-01']
  await db.from('reports').delete().in('report_date', dates)
  const rows = []
  const push = (date, map) => {
    for (const [slug, r] of Object.entries(map)) {
      rows.push({
        outlet_id: outletId(slug),
        report_date: date,
        tahu_terjual: r.terjual,
        sisa_total_pcs: r.sisa,
        sisa_papan: r.papan,
        tahu_tester: r.tester,
        sisa_kemarin: r.kemarin,
        created_by: workerByOutlet[slug],
      })
    }
  }
  push('2026-05-30', REPORTS_0530)
  push('2026-05-31', REPORTS_0531)
  push('2026-06-01', REPORTS_0601)
  await db.from('reports').insert(rows)

  console.log('→ Seeding announcement + LMS item')
  const annTitle = 'Selamat datang di TSA Sales!'
  const { data: annEx } = await db.from('announcements').select('id').eq('title', annTitle).maybeSingle()
  if (!annEx) {
    await db.from('announcements').insert({
      title: annTitle,
      body: 'Mulai hari ini semua laporan penjualan lewat aplikasi ya. Lapor tiap 4 jam seperti biasa. Semangat tim!',
      created_by: owner.id,
    })
  }
  const lmsTitle = 'Cara Menawarkan Tahu ke Pelanggan Baru'
  const { data: lmsEx } = await db.from('lms_items').select('id').eq('title', lmsTitle).maybeSingle()
  if (!lmsEx) {
    await db.from('lms_items').insert({
      type: 'video',
      title: lmsTitle,
      description: 'Video singkat teknik penawaran agar penjualan naik. Tonton sampai selesai.',
      external_url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      required: true,
    })
  }

  console.log('\n✓ Seed complete.')
  console.log('  Owner login : Afyran (Pemilik)  PIN', OWNER.pin)
  for (const o of OUTLETS) console.log(`  Worker login: ${o.name}  PIN ${o.pin}`)
}

main().catch((e) => {
  console.error('Seed failed:', e.message || e)
  process.exit(1)
})
