import { useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { supabase } from '../../lib/supabase'
import { useData } from '../../context/DataContext'
import { reportDates, soldOn } from '../../lib/selectors'
import { clock, num, papanLabel, pcsToPapan, shortDate, todayJakarta } from '../../lib/format'
import type { Report } from '../../lib/types'
import { Icon } from '../../components/Icon'
import { EmptyState, Modal, Spinner } from '../../components/ui'

function addDays(iso: string, delta: number): string {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d + delta)).toISOString().slice(0, 10)
}

export function ReportsPage() {
  const { outlets, reports, profiles, loading, refresh } = useData()
  const today = todayJakarta()
  const [from, setFrom] = useState(addDays(today, -6))
  const [to, setTo] = useState(today)
  const [workerId, setWorkerId] = useState('all')
  const [outletId, setOutletId] = useState('all')
  const [editing, setEditing] = useState<Report | null>(null)

  const workers = useMemo(
    () => profiles.filter((p) => p.role === 'worker').sort((a, b) => a.display_name.localeCompare(b.display_name)),
    [profiles],
  )

  const fReports = useMemo(
    () => reports.filter((r) =>
      (workerId === 'all' || r.created_by === workerId) &&
      (outletId === 'all' || r.outlet_id === outletId),
    ),
    [reports, workerId, outletId],
  )

  // Columns/series narrow to the chosen outlet so the rest of the page stays readable.
  const visibleOutlets = useMemo(
    () => (outletId === 'all' ? outlets : outlets.filter((o) => o.id === outletId)),
    [outlets, outletId],
  )

  const outletName = (id: string) => outlets.find((o) => o.id === id)?.name ?? '—'
  const workerName = (id: string | null) => profiles.find((p) => p.id === id)?.display_name ?? '—'

  const dates = useMemo(
    () => reportDates(fReports).filter((d) => d >= from && d <= to).sort(),
    [fReports, from, to],
  )

  const trend = dates.map((d) => ({
    date: shortDate(d),
    total: visibleOutlets.reduce((s, o) => s + soldOn(fReports, o.id, d), 0),
  }))

  const perOutlet = visibleOutlets
    .map((o) => ({ name: o.name.replace('TSA ', ''), total: dates.reduce((s, d) => s + soldOn(fReports, o.id, d), 0) }))
    .sort((a, b) => b.total - a.total)

  const grandTotal = perOutlet.reduce((s, o) => s + o.total, 0)

  const transactions = useMemo(
    () => fReports.filter((r) => r.report_date >= from && r.report_date <= to),
    [fReports, from, to],
  )

  function exportCsv() {
    const header = ['Tanggal', 'Jam', 'Outlet', 'Pekerja', 'Terjual', 'Sisa', 'Papan', 'Tester']
    const rows = transactions.map((r) => [
      r.report_date, clock(r.created_at), outletName(r.outlet_id), workerName(r.created_by),
      r.tahu_terjual, r.sisa_total_pcs, r.sisa_papan ?? '', r.tahu_tester,
    ])
    const esc = (v: unknown) => { const s = String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s }
    const csv = [header, ...rows].map((r) => r.map(esc).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `laporan-tsa-${from}_${to}.csv`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  async function removeReport(r: Report) {
    if (!window.confirm(`Hapus laporan ${outletName(r.outlet_id)} (${shortDate(r.report_date)}, ${num(r.tahu_terjual)} pcs)?`)) return
    await supabase.from('reports').delete().eq('id', r.id)
    await refresh()
  }

  if (loading) return <Spinner />

  const filteredWorker = workers.find((w) => w.id === workerId)
  const filteredOutlet = outlets.find((o) => o.id === outletId)
  const scopeLabel = [filteredOutlet?.name, filteredWorker?.display_name].filter(Boolean).join(' · ')

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-brand-ink">Laporan</h1>
          <p className="mt-0.5 text-sm text-brand-muted">Rekap penjualan per tanggal, outlet & pekerja</p>
        </div>
        <button onClick={exportCsv} className="btn-secondary text-sm"><Icon name="download" size={16} /> Ekspor CSV</button>
      </div>

      <div className="card flex flex-wrap items-end gap-4 p-4">
        <label className="block">
          <span className="label">Dari</span>
          <input type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} className="input" />
        </label>
        <label className="block">
          <span className="label">Sampai</span>
          <input type="date" value={to} min={from} max={today} onChange={(e) => setTo(e.target.value)} className="input" />
        </label>
        <label className="block">
          <span className="label">Outlet</span>
          <select value={outletId} onChange={(e) => setOutletId(e.target.value)} className="input">
            <option value="all">Semua outlet</option>
            {outlets.map((o) => (
              <option key={o.id} value={o.id}>{o.name}</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="label">Pekerja</span>
          <select value={workerId} onChange={(e) => setWorkerId(e.target.value)} className="input">
            <option value="all">Semua pekerja</option>
            {workers.map((w) => (
              <option key={w.id} value={w.id}>{w.display_name}</option>
            ))}
          </select>
        </label>
        <div className="ml-auto text-right">
          <p className="text-xs text-brand-muted">Total periode{scopeLabel ? ` · ${scopeLabel}` : ''}</p>
          <p className="text-2xl font-extrabold tnum text-brand-primary">{num(grandTotal)} pcs</p>
        </div>
      </div>

      {dates.length === 0 ? (
        <EmptyState icon="chart" title="Tidak ada data pada rentang ini" hint="Coba ubah tanggal atau pilih pekerja lain." />
      ) : (
        <>
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="card p-4">
              <h2 className="mb-3 text-sm font-bold text-brand-ink">Tren penjualan harian</h2>
              <ResponsiveContainer width="100%" height={220}>
                <LineChart data={trend} margin={{ left: -16, right: 8, top: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ECE3D6" />
                  <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#8A7B6D' }} />
                  <YAxis tick={{ fontSize: 12, fill: '#8A7B6D' }} />
                  <Tooltip />
                  <Line type="monotone" dataKey="total" stroke="#E23B2E" strokeWidth={2.5} dot={{ r: 3 }} name="Terjual" />
                </LineChart>
              </ResponsiveContainer>
            </div>

            <div className="card p-4">
              <h2 className="mb-3 text-sm font-bold text-brand-ink">Penjualan per outlet</h2>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={perOutlet} margin={{ left: -16, right: 8, top: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ECE3D6" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#8A7B6D' }} />
                  <YAxis tick={{ fontSize: 12, fill: '#8A7B6D' }} />
                  <Tooltip />
                  <Bar dataKey="total" fill="#E8A317" radius={[6, 6, 0, 0]} name="Terjual" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="card overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-brand-border text-left text-brand-muted">
                  <th className="px-4 py-3 font-semibold">Tanggal</th>
                  {visibleOutlets.map((o) => <th key={o.id} className="px-4 py-3 text-right font-semibold">{o.name.replace('TSA ', '')}</th>)}
                  <th className="px-4 py-3 text-right font-bold">Total</th>
                </tr>
              </thead>
              <tbody>
                {dates.slice().reverse().map((d) => {
                  const cells = visibleOutlets.map((o) => soldOn(fReports, o.id, d))
                  const total = cells.reduce((s, n) => s + n, 0)
                  return (
                    <tr key={d} className="border-b border-brand-border last:border-0">
                      <td className="px-4 py-3 font-medium text-brand-ink">{shortDate(d)}</td>
                      {cells.map((c, i) => <td key={i} className="px-4 py-3 text-right tnum text-brand-ink">{c ? num(c) : '-'}</td>)}
                      <td className="px-4 py-3 text-right font-extrabold tnum text-brand-primary">{num(total)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          <div>
            <h2 className="mb-2 text-sm font-bold text-brand-ink">Semua transaksi <span className="font-medium text-brand-muted">({transactions.length})</span></h2>
            <div className="card overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-brand-border text-left text-brand-muted">
                    <th className="px-4 py-3 font-semibold">Tanggal</th>
                    <th className="px-4 py-3 font-semibold">Jam</th>
                    <th className="px-4 py-3 font-semibold">Outlet</th>
                    <th className="px-4 py-3 font-semibold">Pekerja</th>
                    <th className="px-4 py-3 text-right font-semibold">Terjual</th>
                    <th className="px-4 py-3 text-right font-semibold">Sisa</th>
                    <th className="px-4 py-3 text-right font-semibold">Papan</th>
                    <th className="px-4 py-3 text-right font-semibold">Tester</th>
                    <th className="px-4 py-3 text-right font-semibold">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((r) => (
                    <tr key={r.id} className="border-b border-brand-border last:border-0">
                      <td className="px-4 py-3 font-medium text-brand-ink">{shortDate(r.report_date)}</td>
                      <td className="px-4 py-3 tnum text-brand-muted">{clock(r.created_at)}</td>
                      <td className="px-4 py-3 text-brand-ink">{outletName(r.outlet_id).replace('TSA ', '')}</td>
                      <td className="px-4 py-3 text-brand-ink">{workerName(r.created_by)}</td>
                      <td className="px-4 py-3 text-right font-bold tnum text-brand-ink">{num(r.tahu_terjual)}</td>
                      <td className="px-4 py-3 text-right tnum text-brand-muted">{num(r.sisa_total_pcs)}</td>
                      <td className="px-4 py-3 text-right tnum text-brand-muted">{papanLabel(r.sisa_papan)}</td>
                      <td className="px-4 py-3 text-right tnum text-brand-muted">{r.tahu_tester ? num(r.tahu_tester) : '-'}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <button onClick={() => setEditing(r)} className="grid h-8 w-8 place-items-center rounded-lg text-brand-muted hover:bg-brand-bg hover:text-brand-accent" aria-label="Edit laporan">
                            <Icon name="edit" size={16} />
                          </button>
                          <button onClick={() => removeReport(r)} className="grid h-8 w-8 place-items-center rounded-lg text-brand-muted hover:bg-brand-bg hover:text-brand-primary" aria-label="Hapus laporan">
                            <Icon name="trash" size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      <EditReportModal report={editing} onClose={() => setEditing(null)} onSaved={refresh} />
    </div>
  )
}

function EditReportModal({ report, onClose, onSaved }: {
  report: Report | null
  onClose: () => void
  onSaved: () => Promise<void>
}) {
  const { outlets } = useData()
  const [form, setForm] = useState({ report_date: '', tahu_terjual: '', sisa_total_pcs: '', tahu_tester: '', sisa_kemarin: '' })
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  // Hydrate the form whenever a different report is opened.
  const [seededId, setSeededId] = useState('')
  if (report && report.id !== seededId) {
    setSeededId(report.id)
    setForm({
      report_date: report.report_date,
      tahu_terjual: String(report.tahu_terjual),
      sisa_total_pcs: String(report.sisa_total_pcs),
      tahu_tester: String(report.tahu_tester),
      sisa_kemarin: String(report.sisa_kemarin),
    })
    setErr('')
  }

  if (!report) return null
  const ppp = outlets.find((o) => o.id === report.outlet_id)?.pcs_per_papan ?? 158
  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }))

  async function save() {
    if (!report) return
    setBusy(true); setErr('')
    const sisa = Number(form.sisa_total_pcs) || 0
    const { error } = await supabase.from('reports').update({
      report_date: form.report_date,
      tahu_terjual: Number(form.tahu_terjual) || 0,
      sisa_total_pcs: sisa,
      sisa_papan: pcsToPapan(sisa, ppp),
      tahu_tester: Number(form.tahu_tester) || 0,
      sisa_kemarin: Number(form.sisa_kemarin) || 0,
    }).eq('id', report.id)
    setBusy(false)
    if (error) { setErr(error.message); return }
    await onSaved()
    onClose()
  }

  return (
    <Modal open={!!report} onClose={onClose} title="Edit laporan">
      <div className="space-y-4">
        <label className="block">
          <span className="label">Tanggal</span>
          <input type="date" value={form.report_date} onChange={(e) => set('report_date')(e.target.value)} className="input" />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <EditField label="Tahu Terjual (pcs)" value={form.tahu_terjual} onChange={set('tahu_terjual')} />
          <EditField label="Sisa Total (pcs)" value={form.sisa_total_pcs} onChange={set('sisa_total_pcs')} />
          <EditField label="Tahu Tester (pcs)" value={form.tahu_tester} onChange={set('tahu_tester')} />
          <EditField label="Sisa Kemarin (pcs)" value={form.sisa_kemarin} onChange={set('sisa_kemarin')} />
        </div>
        <p className="text-xs text-brand-muted">Papan dihitung ulang otomatis dari sisa total ({ppp} pcs/papan).</p>
        {err && <p className="text-sm font-medium text-brand-primary">{err}</p>}
        <div className="flex gap-2">
          <button onClick={onClose} className="btn-secondary flex-1">Batal</button>
          <button onClick={save} disabled={busy} className="btn-primary flex-1">{busy ? 'Menyimpan…' : 'Simpan'}</button>
        </div>
      </div>
    </Modal>
  )
}

function EditField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      <input type="number" inputMode="numeric" min={0} value={value} onChange={(e) => onChange(e.target.value)} className="input tnum" />
    </label>
  )
}
