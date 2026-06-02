// Indonesian-locale formatting helpers.

export const nf = new Intl.NumberFormat('id-ID')

/** 1230 -> "1.230" */
export function num(n: number | null | undefined): string {
  if (n == null) return '-'
  return nf.format(n)
}

/** pcs -> papan (boards), 1 decimal. e.g. 1230 / 158 -> 7.8 */
export function pcsToPapan(pcs: number, pcsPerPapan = 158): number {
  if (!pcsPerPapan) return 0
  return Math.round((pcs / pcsPerPapan) * 10) / 10
}

/** "7,8" — Indonesian decimal comma */
export function papanLabel(papan: number | null | undefined): string {
  if (papan == null) return '-'
  return papan.toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
}

const DAYS = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu']
const MONTHS = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
]

/** "2026-06-01" -> "Senin, 1 Juni 2026" */
export function longDate(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number)
  const dt = new Date(y, m - 1, d)
  return `${DAYS[dt.getDay()]}, ${d} ${MONTHS[m - 1]} ${y}`
}

/** "2026-06-01" -> "1 Jun" (compact, for charts/tables) */
export function shortDate(isoDate: string): string {
  const [, m, d] = isoDate.split('-').map(Number)
  return `${d} ${MONTHS[m - 1].slice(0, 3)}`
}

/** Today's date in Asia/Jakarta as YYYY-MM-DD */
export function todayJakarta(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date())
  return parts // en-CA gives YYYY-MM-DD
}

/** Relative "time ago" in Indonesian, from an ISO timestamp. */
export function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime()
  const min = Math.floor(diff / 60000)
  if (min < 1) return 'baru saja'
  if (min < 60) return `${min} mnt lalu`
  const hr = Math.floor(min / 60)
  if (hr < 24) return `${hr} jam lalu`
  const day = Math.floor(hr / 24)
  return `${day} hari lalu`
}

/** Clock time HH:mm in Asia/Jakarta for a timestamp. */
export function clock(iso: string): string {
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso))
}
