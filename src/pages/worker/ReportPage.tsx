import { useMemo, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../context/AuthContext'
import { useData } from '../../context/DataContext'
import { latestByOutlet } from '../../lib/selectors'
import { longDate, num, papanLabel, pcsToPapan, todayJakarta, clock } from '../../lib/format'
import { Icon } from '../../components/Icon'
import { Badge, EmptyState } from '../../components/ui'

function addDays(iso: string, delta: number): string {
  const [y, m, d] = iso.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d + delta))
  return dt.toISOString().slice(0, 10)
}

export function ReportPage() {
  const { session, profile } = useAuth()
  const { outlets, reports, refresh } = useData()
  const today = todayJakarta()

  const outlet = outlets.find((o) => o.id === profile?.outlet_id) ?? null
  const ppp = outlet?.pcs_per_papan ?? 158

  const yesterdayRemaining = outlet ? latestByOutlet(reports, outlet.id, addDays(today, -1))?.sisa_total_pcs ?? 0 : 0
  const todaysReports = useMemo(
    () => (outlet ? reports.filter((r) => r.outlet_id === outlet.id && r.report_date === today) : []),
    [reports, outlet, today],
  )

  const [terjual, setTerjual] = useState('')
  const [sisa, setSisa] = useState('')
  const [tester, setTester] = useState('')
  const [kemarin, setKemarin] = useState(String(yesterdayRemaining || ''))
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)

  if (!outlet) {
    return <EmptyState icon="store" title="Outlet belum diatur" hint="Hubungi pemilik untuk menautkan akunmu ke sebuah outlet." />
  }

  const sisaNum = Number(sisa) || 0
  const papan = pcsToPapan(sisaNum, ppp)

  async function submit() {
    setBusy(true)
    const { error } = await supabase.from('reports').insert({
      outlet_id: outlet!.id,
      report_date: today,
      tahu_terjual: Number(terjual) || 0,
      sisa_total_pcs: sisaNum,
      sisa_papan: papan,
      tahu_tester: Number(tester) || 0,
      sisa_kemarin: Number(kemarin) || 0,
      created_by: session?.user.id ?? null,
    })
    setBusy(false)
    if (!error) {
      setDone(true)
      setTerjual(''); setSisa(''); setTester('')
      await refresh()
      setTimeout(() => setDone(false), 2500)
    }
  }

  const canSubmit = terjual !== '' && sisa !== '' && !busy

  return (
    <div className="space-y-5">
      <div>
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-extrabold text-brand-ink">Lapor Penjualan</h1>
          {todaysReports.length > 0 && <Badge tone="primary">Update ke-{todaysReports.length + 1} hari ini</Badge>}
        </div>
        <p className="mt-0.5 text-sm text-brand-muted">{longDate(today)}</p>
      </div>

      {done && (
        <div className="flex items-center gap-2 rounded-xl bg-brand-success-tint px-4 py-3 text-sm font-semibold text-brand-success">
          <Icon name="check" size={18} /> Laporan terkirim. Terima kasih!
        </div>
      )}

      <div className="card space-y-4 p-5">
        <NumField label="Tahu Terjual (pcs)" value={terjual} onChange={setTerjual} icon="box" autoFocus placeholder="0" />
        <div>
          <NumField label="Sisa Total Tahu (pcs)" value={sisa} onChange={setSisa} icon="store" placeholder="0" />
          {sisa !== '' && <p className="mt-1.5 text-xs font-semibold text-brand-accent">= {papanLabel(papan)} papan</p>}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <NumField label="Tahu Tester (pcs)" value={tester} onChange={setTester} placeholder="0" />
          <NumField label="Sisa Kemarin (pcs)" value={kemarin} onChange={setKemarin} placeholder="0" />
        </div>

        {/* WhatsApp-style preview */}
        <div className="rounded-xl border border-brand-border bg-brand-bg p-3 text-sm leading-relaxed text-brand-ink">
          <p className="font-bold uppercase">{outlet.name}</p>
          <p className="text-brand-muted">{longDate(today)}</p>
          <p>Tahu Terjual: {num(Number(terjual) || 0)} pcs</p>
          <p>Sisa Total Tahu: {num(sisaNum)} pcs ({papanLabel(papan)} papan)</p>
          {Number(tester) > 0 && <p>Tahu tester: {num(Number(tester))} pcs</p>}
          <p>Tahu sisa kemarin: {num(Number(kemarin) || 0)} pcs</p>
        </div>

        <button onClick={submit} disabled={!canSubmit} className="btn-primary w-full">
          <Icon name="check" size={18} /> {busy ? 'Mengirim…' : 'Kirim Laporan'}
        </button>
      </div>

      {todaysReports.length > 0 && (
        <div>
          <h2 className="mb-2 text-sm font-bold text-brand-ink">Laporan hari ini</h2>
          <div className="space-y-2">
            {todaysReports.map((r) => (
              <div key={r.id} className="card flex items-center justify-between px-4 py-3">
                <div>
                  <p className="font-bold tnum text-brand-ink">{num(r.tahu_terjual)} pcs terjual</p>
                  <p className="text-xs text-brand-muted">Sisa {num(r.sisa_total_pcs)} pcs · {papanLabel(r.sisa_papan)} papan</p>
                </div>
                <span className="flex items-center gap-1 text-xs text-brand-muted"><Icon name="clock" size={14} />{clock(r.created_at)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

function NumField({ label, value, onChange, icon, placeholder, autoFocus }: {
  label: string
  value: string
  onChange: (v: string) => void
  icon?: Parameters<typeof Icon>[0]['name']
  placeholder?: string
  autoFocus?: boolean
}) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      <span className="relative block">
        {icon && <Icon name={icon} size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-brand-muted" />}
        <input
          type="number"
          inputMode="numeric"
          min={0}
          value={value}
          autoFocus={autoFocus}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={`input tnum ${icon ? 'pl-10' : ''}`}
        />
      </span>
    </label>
  )
}
