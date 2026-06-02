import { useState } from 'react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../context/AuthContext'
import { useData } from '../../context/DataContext'
import type { LmsItem } from '../../lib/types'
import { Icon } from '../../components/Icon'
import { Badge, EmptyState, Spinner } from '../../components/ui'

export function lmsUrl(item: LmsItem): string | null {
  if (item.external_url) return item.external_url
  if (item.storage_path) return supabase.storage.from('lms').getPublicUrl(item.storage_path).data.publicUrl
  return null
}

export function LearnPage() {
  const { session } = useAuth()
  const { lmsItems, lmsCompletions, loading, refresh } = useData()
  const [busy, setBusy] = useState<string | null>(null)

  if (loading) return <Spinner />

  const isDone = (itemId: string) => lmsCompletions.some((c) => c.lms_item_id === itemId && c.user_id === session?.user.id && c.completed_at)

  async function complete(item: LmsItem) {
    if (!session) return
    setBusy(item.id)
    await supabase.from('lms_completions').upsert(
      { lms_item_id: item.id, user_id: session.user.id, progress: 100, completed_at: new Date().toISOString() },
      { onConflict: 'lms_item_id,user_id' },
    )
    await refresh()
    setBusy(null)
  }

  const required = lmsItems.filter((i) => i.required)
  const doneCount = required.filter((i) => isDone(i.id)).length

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-extrabold text-brand-ink">Belajar</h1>
        <p className="mt-0.5 text-sm text-brand-muted">Materi & video dari pemilik</p>
      </div>

      {required.length > 0 && (
        <div className="card flex items-center justify-between p-4">
          <div>
            <p className="text-sm font-semibold text-brand-ink">Materi wajib</p>
            <p className="text-xs text-brand-muted">Selesaikan semua materi wajib</p>
          </div>
          <span className="text-lg font-extrabold tnum text-brand-primary">{doneCount}/{required.length}</span>
        </div>
      )}

      {lmsItems.length === 0 ? (
        <EmptyState icon="learn" title="Belum ada materi" hint="Materi belajar dari pemilik akan muncul di sini." />
      ) : (
        <div className="space-y-2">
          {lmsItems.map((item) => {
            const done = isDone(item.id)
            const url = lmsUrl(item)
            return (
              <div key={item.id} className="card p-4">
                <div className="flex items-start gap-3">
                  <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${item.type === 'video' ? 'bg-brand-primary-tint text-brand-primary' : 'bg-brand-accent-tint text-brand-accent'}`}>
                    <Icon name={item.type === 'video' ? 'play' : 'doc'} size={20} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="font-bold text-brand-ink">{item.title}</p>
                      {item.required && <Badge tone="primary">Wajib</Badge>}
                    </div>
                    {item.description && <p className="mt-0.5 text-sm text-brand-muted">{item.description}</p>}
                  </div>
                  {done && <Icon name="check" size={20} className="shrink-0 text-brand-success" />}
                </div>
                <div className="mt-3 flex gap-2">
                  {url && (
                    <a href={url} target="_blank" rel="noreferrer" className="btn-secondary flex-1 text-sm">
                      <Icon name={item.type === 'video' ? 'play' : 'doc'} size={16} /> {item.type === 'video' ? 'Tonton' : 'Buka'}
                    </a>
                  )}
                  <button onClick={() => complete(item)} disabled={done || busy === item.id} className="btn-primary flex-1 text-sm">
                    <Icon name="check" size={16} /> {done ? 'Selesai' : busy === item.id ? '…' : 'Tandai selesai'}
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
