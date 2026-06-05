import { useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useData } from '../../context/DataContext'
import { reportDates, soldOn } from '../../lib/selectors'
import { clock, num, papanLabel, shortDate, todayJakarta } from '../../lib/format'
import { Icon } from '../../components/Icon'
import { EmptyState, Spinner } from '../../components/ui'

function addDays(iso: string, delta: number): string {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d + delta)).toISOString().slice(0, 10)
}

export function ReportsPage() {
  const { outlets, reports, profiles, loading } = useData()
  const today = todayJakarta()
  const [from, setFrom] = useState(addDays(today, -6))
  const [to, setTo] = useState(today)
  const [workerId, setWorkerId] = useState('all')

  const workers = useMemo(
    () => profiles.filter((p) => p.role === 'worker').sort((a, b) => a.display_name.localeCompare(b.display_name)),
    [profiles],
  )

  const fReports = useMemo(
    () => (workerId === 'all' ? reports : reports.filter((r) => r.created_by === workerId)),
    [reports, workerId],
  )

  const outletName = (id: string) => outlets.find((o) => o.id === id)?.name ?? '—'
  const workerName = (id: string | null) => profiles.find((p) => p.id === id)?.display_name ?? '—'

  const dates = useMemo(
    () => reportDates(fReports).filter((d) => d >= from && d <= to).sort(),
    [fReports, from, to],
  )

  const trend = dates.map((d) => ({
    date: shortDate(d),
    total: outlets.reduce((s, o) => s + soldOn(fReports, o.id, d), 0),
  }))

  const perOutlet = outlets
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

  if (loading) return <Spinner />

  const filteredWorker = workers.find((w) => w.id === workerId)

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
          <span className="label">Pekerja</span>
          <select value={workerId} onChange={(e) => setWorkerId(e.target.value)} className="input">
            <option value="all">Semua pekerja</option>
            {workers.map((w) => (
              <option key={w.id} value={w.id}>{w.display_name}</option>
            ))}
          </select>
        </label>
        <div className="ml-auto text-right">
          <p className="text-xs text-brand-muted">Total periode{filteredWorker ? ` · ${filteredWorker.display_name}` : ''}</p>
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
                  {outlets.map((o) => <th key={o.id} className="px-4 py-3 text-right font-semibold">{o.name.replace('TSA ', '')}</th>)}
                  <th className="px-4 py-3 text-right font-bold">Total</th>
                </tr>
              </thead>
              <tbody>
                {dates.slice().reverse().map((d) => {
                  const cells = outlets.map((o) => soldOn(fReports, o.id, d))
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
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
