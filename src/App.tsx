import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import { DataProvider } from './context/DataContext'
import { Login } from './pages/Login'
import { WorkerLayout } from './components/WorkerLayout'
import { OwnerLayout } from './components/OwnerLayout'
import { Spinner } from './components/ui'
import { Logo } from './components/Logo'

import { ReportPage } from './pages/worker/ReportPage'
import { LivePage } from './pages/worker/LivePage'
import { TeamPage } from './pages/worker/TeamPage'
import { LearnPage } from './pages/worker/LearnPage'

import { Dashboard } from './pages/owner/Dashboard'
import { ReportsPage } from './pages/owner/ReportsPage'
import { TeamsPage } from './pages/owner/TeamsPage'
import { LmsManagePage } from './pages/owner/LmsManagePage'
import { AnnouncementsPage } from './pages/owner/AnnouncementsPage'
import { SettingsPage } from './pages/owner/SettingsPage'

function FullScreen({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-[100svh] place-items-center bg-brand-bg">
      <div className="flex flex-col items-center gap-4">
        <Logo size="lg" />
        {children}
      </div>
    </div>
  )
}

function Routed() {
  const { session, profile, loading } = useAuth()

  if (loading) return <FullScreen><Spinner /></FullScreen>
  if (!session) return <Login />
  if (!profile) return <FullScreen><Spinner label="Menyiapkan akun…" /></FullScreen>

  return (
    <DataProvider>
      <BrowserRouter basename={import.meta.env.BASE_URL}>
        <Routes>
          {profile.role === 'owner' ? (
            <Route element={<OwnerLayout />}>
              <Route path="/owner" element={<Dashboard />} />
              <Route path="/owner/laporan" element={<ReportsPage />} />
              <Route path="/owner/tim" element={<TeamsPage />} />
              <Route path="/owner/belajar" element={<LmsManagePage />} />
              <Route path="/owner/pengumuman" element={<AnnouncementsPage />} />
              <Route path="/owner/pengaturan" element={<SettingsPage />} />
              <Route path="*" element={<Navigate to="/owner" replace />} />
            </Route>
          ) : (
            <Route element={<WorkerLayout />}>
              <Route path="/lapor" element={<ReportPage />} />
              <Route path="/live" element={<LivePage />} />
              <Route path="/tim" element={<TeamPage />} />
              <Route path="/belajar" element={<LearnPage />} />
              <Route path="*" element={<Navigate to="/lapor" replace />} />
            </Route>
          )}
        </Routes>
      </BrowserRouter>
    </DataProvider>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <Routed />
    </AuthProvider>
  )
}
