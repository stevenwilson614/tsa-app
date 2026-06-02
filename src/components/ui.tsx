import type { ReactNode } from 'react'
import { Icon, type IconName } from './Icon'

export function Spinner({ label }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-brand-muted">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-border border-t-brand-primary" />
      {label && <p className="text-sm">{label}</p>}
    </div>
  )
}

export function EmptyState({ icon, title, hint }: { icon: IconName; title: string; hint?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-brand-border px-6 py-12 text-center">
      <div className="mb-1 grid h-12 w-12 place-items-center rounded-full bg-brand-bg text-brand-muted">
        <Icon name={icon} />
      </div>
      <p className="font-semibold text-brand-ink">{title}</p>
      {hint && <p className="max-w-xs text-sm text-brand-muted">{hint}</p>}
    </div>
  )
}

export function Badge({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'neutral' | 'primary' | 'success' | 'accent' }) {
  const tones = {
    neutral: 'bg-brand-bg text-brand-muted',
    primary: 'bg-brand-primary-tint text-brand-primary',
    success: 'bg-brand-success-tint text-brand-success',
    accent: 'bg-brand-accent-tint text-brand-accent',
  }
  return <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${tones[tone]}`}>{children}</span>
}

export function ProgressBar({ value, tone = 'primary' }: { value: number; tone?: 'primary' | 'success' | 'accent' }) {
  const colors = { primary: 'bg-brand-primary', success: 'bg-brand-success', accent: 'bg-brand-accent' }
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-brand-bg">
      <div className={`h-full rounded-full ${colors[tone]} transition-all`} style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
    </div>
  )
}

export function StatCard({ icon, label, value, sub, tone = 'neutral' }: {
  icon: IconName
  label: string
  value: ReactNode
  sub?: ReactNode
  tone?: 'neutral' | 'primary' | 'accent' | 'success'
}) {
  const iconTone = {
    neutral: 'bg-brand-bg text-brand-muted',
    primary: 'bg-brand-primary-tint text-brand-primary',
    accent: 'bg-brand-accent-tint text-brand-accent',
    success: 'bg-brand-success-tint text-brand-success',
  }
  return (
    <div className="card p-4">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-brand-muted">{label}</span>
        <span className={`grid h-8 w-8 place-items-center rounded-lg ${iconTone[tone]}`}>
          <Icon name={icon} size={18} />
        </span>
      </div>
      <div className="mt-2 text-2xl font-extrabold tnum text-brand-ink">{value}</div>
      {sub && <div className="mt-0.5 text-xs text-brand-muted">{sub}</div>}
    </div>
  )
}

export function Modal({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative z-10 max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-brand-surface p-5 shadow-card sm:rounded-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-brand-ink">{title}</h2>
          <button onClick={onClose} className="grid h-9 w-9 place-items-center rounded-lg text-brand-muted hover:bg-brand-bg" aria-label="Tutup">
            <Icon name="x" size={20} />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}
