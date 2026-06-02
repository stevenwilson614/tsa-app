import type { Outlet, Report, Team } from './types'

/**
 * Each ~4h post is a running daily total, so the "value" for an outlet on a date
 * is its LATEST report that day. `reports` must be sorted desc by report_date then created_at.
 */
export function latestByOutlet(reports: Report[], outletId: string, date?: string): Report | null {
  for (const r of reports) {
    if (r.outlet_id !== outletId) continue
    if (date && r.report_date !== date) continue
    return r
  }
  return null
}

export function soldOn(reports: Report[], outletId: string, date: string): number {
  return latestByOutlet(reports, outletId, date)?.tahu_terjual ?? 0
}

/** Distinct report dates, newest first. */
export function reportDates(reports: Report[]): string[] {
  const seen = new Set<string>()
  for (const r of reports) seen.add(r.report_date)
  return [...seen].sort((a, b) => (a < b ? 1 : -1))
}

/** Sum of an outlet's daily totals across an inclusive date range. */
export function soldInRange(reports: Report[], outletId: string, from: string, to: string): number {
  let total = 0
  for (const d of reportDates(reports)) {
    if (d < from || d > to) continue
    total += soldOn(reports, outletId, d)
  }
  return total
}

export interface OutletStanding {
  outlet: Outlet
  sold: number
  latest: Report | null
}

export function outletStandings(outlets: Outlet[], reports: Report[], date: string): OutletStanding[] {
  return outlets
    .map((o) => {
      const latest = latestByOutlet(reports, o.id, date)
      return { outlet: o, sold: latest?.tahu_terjual ?? 0, latest }
    })
    .sort((a, b) => b.sold - a.sold)
}

export interface TeamStanding {
  team: Team
  sold: number
  outletCount: number
}

export function teamStandings(
  teams: Team[],
  outlets: Outlet[],
  reports: Report[],
  date: string,
): TeamStanding[] {
  return teams
    .map((team) => {
      const members = outlets.filter((o) => o.team_id === team.id)
      const sold = members.reduce((s, o) => s + soldOn(reports, o.id, date), 0)
      return { team, sold, outletCount: members.length }
    })
    .sort((a, b) => b.sold - a.sold)
}

/** Daily totals across all outlets for the last N dates, oldest first (for trend charts). */
export function dailyTotals(
  outlets: Outlet[],
  reports: Report[],
  lastN = 7,
): { date: string; sold: number }[] {
  const dates = reportDates(reports).slice(0, lastN).reverse()
  return dates.map((date) => ({
    date,
    sold: outlets.reduce((s, o) => s + soldOn(reports, o.id, date), 0),
  }))
}
