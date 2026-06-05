export type Role = 'worker' | 'owner'

export interface Team {
  id: string
  name: string
  color: string
  created_at: string
}

export interface Outlet {
  id: string
  name: string
  slug: string
  team_id: string | null
  pcs_per_papan: number
  active: boolean
  created_at: string
}

export interface Profile {
  id: string
  outlet_id: string | null
  role: Role
  display_name: string
  access_code: string | null
  created_at: string
}

export interface Report {
  id: string
  outlet_id: string
  report_date: string // YYYY-MM-DD
  tahu_terjual: number
  sisa_total_pcs: number
  sisa_papan: number | null
  tahu_tester: number
  sisa_kemarin: number
  created_by: string | null
  created_at: string
}

export interface Announcement {
  id: string
  title: string
  body: string
  created_by: string | null
  created_at: string
}

export type LmsType = 'doc' | 'video'

export interface LmsItem {
  id: string
  type: LmsType
  title: string
  description: string | null
  storage_path: string | null
  external_url: string | null
  required: boolean
  created_at: string
}

export interface LmsCompletion {
  id: string
  lms_item_id: string
  user_id: string
  progress: number
  completed_at: string | null
}

export interface Competition {
  id: string
  title: string
  start_date: string // YYYY-MM-DD
  end_date: string // YYYY-MM-DD
  active: boolean
  created_by: string | null
  created_at: string
}

// Joined view rows
export interface OutletWithReport extends Outlet {
  team?: Team | null
  latest?: Report | null
}
