import { useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useData } from '../../context/DataContext'
import { reportDates, soldOn } from '../../lib/selectors'
import { num, shortDate, todayJakarta } from '../../lib/format'
import { Icon } from '../../components/Icon'
import { EmptyState, Spinner } from '../../components/ui'

function addDays(iso: string, delta: number): string {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d + delta)).toISOString().slice(0, 10)
}

export function ReportsPage() {
  const { outlets, reports, loading } = useData()
  const today = todayJakarta()
  const [from, setFrom] = useState(addDays(today, -6))
  const [to, setTo] = useState(today)

  const dates = useMemo(
    () => reportDates(reports).filter((d) => d >= from && d <= to).sort(),
    [reports, from, to],
  )

  const trend = dates.map((d) => ({
    date: shortDate(d),
    total: outlets.reduce((s, o) => s + soldOn(reports, o.id, d), 0),
  }))

  const perOutlet = outlets
    .map((o) => ({ name: o.name.replace('TSA ', ''), total: dates.reduce((s, d) => s + soldOn(reports, o.id, d), 0) }))
    .sort((a, b) => b.total - a.total)

  const grandTotal = perOutlet.reduce((s, o) => s + o.total, 0)

  function exportCsv() {
    const header = ['Tanggal', ...outlets.map((o) => o.name), 'Total']
    const rows = dates.map((d) => {
      const cells = outlets.map((o) => soldOn(reports, o.id, d))
      return [d, ...cells, cells.reduce((s, n) => s + n, 0)]
    })
    const csv = [header, ...rows].map((r) => r.join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `laporan-tsa-${from}_${to}.csv`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  if (loading) return <Spinner />

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-brand-ink">Laporan</h1>
          <p className="mt-0.5 text-sm text-brand-muted">Rekap penjualan per tanggal & outlet</p>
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
        <div className="ml-auto text-right">
          <p className="text-xs text-brand-muted">Total periode</p>
          <p className="text-2xl font-extrabold tnum text-brand-primary">{num(grandTotal)} pcs</p>
        </div>
      </div>

      {dates.length === 0 ? (
        <EmptyState icon="chart" title="Tidak ada data pada rentang ini" hint="Coba ubah tanggal." />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="card p-4">
            <h2 className="mb-3 text-sm font-bold text-brand-ink">Tren penjualan harian</h2>
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={trend} margin={{ left: -16, right: 8, top: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ECE3D6" />
                <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#8A7B6D' }} />
                <YAxis tick={{ fontSize: 12, fill: '#8A7B6D' }} />
                <Tooltip />
                <Line type="monotone" dataKey="total" stroke="#C8362A" strokeWidth={2.5} dot={{ r: 3 }} name="Terjual" />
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
      )}

      {dates.length > 0 && (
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
                const cells = outlets.map((o) => soldOn(reports, o.id, d))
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
      )}
    </div>
  )
}
