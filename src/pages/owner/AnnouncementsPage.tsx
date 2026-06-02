import { useState } from 'react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../context/AuthContext'
import { useData } from '../../context/DataContext'
import { timeAgo } from '../../lib/format'
import { Icon } from '../../components/Icon'
import { EmptyState, Spinner } from '../../components/ui'

export function AnnouncementsPage() {
  const { session } = useAuth()
  const { announcements, loading, refresh } = useData()
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [busy, setBusy] = useState(false)

  if (loading) return <Spinner />

  async function post() {
    if (!title.trim()) return
    setBusy(true)
    await supabase.from('announcements').insert({ title: title.trim(), body: body.trim(), created_by: session?.user.id ?? null })
    setTitle(''); setBody('')
    await refresh()
    setBusy(false)
  }

  async function remove(id: string) {
    await supabase.from('announcements').delete().eq('id', id)
    await refresh()
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-brand-ink">Pengumuman</h1>
        <p className="mt-0.5 text-sm text-brand-muted">Kirim kabar ke semua pekerja secara langsung</p>
      </div>

      <div className="card space-y-3 p-5">
        <label className="block"><span className="label">Judul</span><input value={title} onChange={(e) => setTitle(e.target.value)} className="input" placeholder="Contoh: Stok tambahan sore ini" /></label>
        <label className="block"><span className="label">Isi pesan</span><textarea value={body} onChange={(e) => setBody(e.target.value)} className="input min-h-[90px]" placeholder="Tulis pengumuman…" /></label>
        <button onClick={post} disabled={busy || !title.trim()} className="btn-primary w-full sm:w-auto"><Icon name="announce" size={16} /> {busy ? 'Mengirim…' : 'Kirim pengumuman'}</button>
      </div>

      {announcements.length === 0 ? (
        <EmptyState icon="announce" title="Belum ada pengumuman" />
      ) : (
        <div className="space-y-2">
          {announcements.map((a) => (
            <div key={a.id} className="card p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-bold text-brand-ink">{a.title}</p>
                  {a.body && <p className="mt-0.5 text-sm text-brand-ink/80">{a.body}</p>}
                  <p className="mt-1 text-xs text-brand-muted">{timeAgo(a.created_at)}</p>
                </div>
                <button onClick={() => remove(a.id)} className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-brand-muted hover:bg-brand-bg hover:text-brand-primary" aria-label="Hapus">
                  <Icon name="x" size={18} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
