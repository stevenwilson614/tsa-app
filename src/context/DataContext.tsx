import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from './AuthContext'
import type { Announcement, Competition, LmsCompletion, LmsItem, Outlet, Profile, Report, Team } from '../lib/types'

interface DataState {
  teams: Team[]
  outlets: Outlet[]
  profiles: Profile[]
  reports: Report[]
  announcements: Announcement[]
  lmsItems: LmsItem[]
  lmsCompletions: LmsCompletion[]
  competitions: Competition[]
  /** Owner-controlled flag that gates the team/lomba feature for workers. */
  timMode: boolean
  loading: boolean
  refresh: () => Promise<void>
}

const Ctx = createContext<DataState | undefined>(undefined)

export function DataProvider({ children }: { children: ReactNode }) {
  const { session } = useAuth()
  const [teams, setTeams] = useState<Team[]>([])
  const [outlets, setOutlets] = useState<Outlet[]>([])
  const [profiles, setProfiles] = useState<Profile[]>([])
  const [reports, setReports] = useState<Report[]>([])
  const [announcements, setAnnouncements] = useState<Announcement[]>([])
  const [lmsItems, setLmsItems] = useState<LmsItem[]>([])
  const [lmsCompletions, setLmsCompletions] = useState<LmsCompletion[]>([])
  const [competitions, setCompetitions] = useState<Competition[]>([])
  const [timMode, setTimMode] = useState(false)
  const [loading, setLoading] = useState(true)

  const refresh = useCallback(async () => {
    if (!session) return
    // `competitions` / `app_settings` live in migration 0002 — if it hasn't been
    // applied yet those queries just error out and we fall back to safe defaults.
    const [t, o, p, r, a, li, lc, comp, setting] = await Promise.all([
      supabase.from('teams').select('*').order('name'),
      supabase.from('outlets').select('*').order('name'),
      supabase.from('profiles').select('*'),
      supabase.from('reports').select('*').order('report_date', { ascending: false }).order('created_at', { ascending: false }).limit(500),
      supabase.from('announcements').select('*').order('created_at', { ascending: false }),
      supabase.from('lms_items').select('*').order('created_at', { ascending: false }),
      supabase.from('lms_completions').select('*'),
      supabase.from('competitions').select('*').order('start_date', { ascending: false }),
      supabase.from('app_settings').select('value').eq('key', 'tim_mode').maybeSingle(),
    ])
    setTeams((t.data as Team[]) ?? [])
    setOutlets((o.data as Outlet[]) ?? [])
    setProfiles((p.data as Profile[]) ?? [])
    setReports((r.data as Report[]) ?? [])
    setAnnouncements((a.data as Announcement[]) ?? [])
    setLmsItems((li.data as LmsItem[]) ?? [])
    setLmsCompletions((lc.data as LmsCompletion[]) ?? [])
    setCompetitions((comp.data as Competition[]) ?? [])
    setTimMode((setting.data?.value as boolean | undefined) === true)
    setLoading(false)
  }, [session])

  useEffect(() => {
    if (!session) {
      setLoading(false)
      return
    }
    setLoading(true)
    refresh()
    const channel = supabase
      .channel('tsa-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'reports' }, () => refresh())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'announcements' }, () => refresh())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'lms_items' }, () => refresh())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'lms_completions' }, () => refresh())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'outlets' }, () => refresh())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'competitions' }, () => refresh())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'app_settings' }, () => refresh())
      .subscribe()
    return () => {
      supabase.removeChannel(channel)
    }
  }, [session, refresh])

  const value: DataState = {
    teams, outlets, profiles, reports, announcements, lmsItems, lmsCompletions,
    competitions, timMode, loading, refresh,
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useData() {
  const v = useContext(Ctx)
  if (!v) throw new Error('useData must be used within DataProvider')
  return v
}
