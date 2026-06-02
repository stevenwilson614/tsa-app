import { useState } from 'react'
import { supabase } from '../../lib/supabase'
import { useData } from '../../context/DataContext'
import type { LmsType } from '../../lib/types'
import { Icon } from '../../components/Icon'
import { Badge, EmptyState, Modal, Spinner } from '../../components/ui'

export function LmsManagePage() {
  const { lmsItems, lmsCompletions, profiles, loading, refresh } = useData()
  const [open, setOpen] = useState(false)
  const workers = profiles.filter((p) => p.role === 'worker')

  if (loading) return <Spinner />

  async function remove(id: string) {
    await supabase.from('lms_items').delete().eq('id', id)
    await refresh()
  }

  const completed = (itemId: string, userId: string) =>
    lmsCompletions.some((c) => c.lms_item_id === itemId && c.user_id === userId && c.completed_at)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-brand-ink">Materi (LMS)</h1>
          <p className="mt-0.5 text-sm text-brand-muted">Bagikan dokumen & video untuk pekerja</p>
        </div>
        <button onClick={() => setOpen(true)} className="btn-primary text-sm"><Icon name="plus" size={16} /> Tambah materi</button>
      </div>

      {lmsItems.length === 0 ? (
        <EmptyState icon="learn" title="Belum ada materi" hint="Tambahkan video atau dokumen pertama." />
      ) : (
        <div className="space-y-2">
          {lmsItems.map((item) => (
            <div key={item.id} className="card flex items-center gap-3 p-4">
              <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${item.type === 'video' ? 'bg-brand-primary-tint text-brand-primary' : 'bg-brand-accent-tint text-brand-accent'}`}>
                <Icon name={item.type === 'video' ? 'play' : 'doc'} size={20} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="truncate font-bold text-brand-ink">{item.title}</p>
                  {item.required && <Badge tone="primary">Wajib</Badge>}
                </div>
                <p className="text-xs text-brand-muted">{lmsCompletions.filter((c) => c.lms_item_id === item.id && c.completed_at).length}/{workers.length} pekerja selesai</p>
              </div>
              <button onClick={() => remove(item.id)} className="grid h-9 w-9 place-items-center rounded-lg text-brand-muted hover:bg-brand-bg hover:text-brand-primary" aria-label="Hapus">
                <Icon name="x" size={18} />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Completion matrix */}
      {lmsItems.length > 0 && workers.length > 0 && (
        <div>
          <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-brand-muted">Progres penyelesaian</h2>
          <div className="card overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-brand-border text-left text-brand-muted">
                  <th className="px-4 py-3 font-semibold">Pekerja</th>
                  {lmsItems.map((it) => <th key={it.id} className="px-3 py-3 text-center font-semibold">{it.title.length > 18 ? it.title.slice(0, 16) + '…' : it.title}</th>)}
                </tr>
              </thead>
              <tbody>
                {workers.map((w) => (
                  <tr key={w.id} className="border-b border-brand-border last:border-0">
                    <td className="px-4 py-3 font-medium text-brand-ink">{w.display_name}</td>
                    {lmsItems.map((it) => (
                      <td key={it.id} className="px-3 py-3 text-center">
                        {completed(it.id, w.id)
                          ? <Icon name="check" size={18} className="mx-auto text-brand-success" />
                          : <span className="text-brand-border">—</span>}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <AddMaterialModal open={open} onClose={() => setOpen(false)} onSaved={refresh} />
    </div>
  )
}

function AddMaterialModal({ open, onClose, onSaved }: { open: boolean; onClose: () => void; onSaved: () => Promise<void> }) {
  const [type, setType] = useState<LmsType>('video')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [url, setUrl] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [required, setRequired] = useState(true)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  function reset() {
    setType('video'); setTitle(''); setDescription(''); setUrl(''); setFile(null); setRequired(true); setErr('')
  }

  async function save() {
    setBusy(true); setErr('')
    try {
      let storage_path: string | null = null
      let external_url: string | null = url.trim() || null
      if (file) {
        const path = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.\-_]/g, '_')}`
        const { error } = await supabase.storage.from('lms').upload(path, file)
        if (error) throw error
        storage_path = path
        external_url = null
      }
      if (!storage_path && !external_url) throw new Error('Isi URL atau unggah berkas.')
      const { error } = await supabase.from('lms_items').insert({ type, title: title.trim(), description: description.trim() || null, storage_path, external_url, required })
      if (error) throw error
      await onSaved()
      reset()
      onClose()
    } catch (e) {
      setErr((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Tambah materi">
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-1 rounded-xl bg-brand-bg p-1">
          {(['video', 'doc'] as const).map((t) => (
            <button key={t} onClick={() => setType(t)} className={`rounded-lg py-2 text-sm font-bold transition ${type === t ? 'bg-brand-surface text-brand-primary shadow-card' : 'text-brand-muted'}`}>
              {t === 'video' ? 'Video' : 'Dokumen'}
            </button>
          ))}
        </div>
        <label className="block"><span className="label">Judul</span><input value={title} onChange={(e) => setTitle(e.target.value)} className="input" placeholder="Contoh: Teknik penawaran" /></label>
        <label className="block"><span className="label">Deskripsi (opsional)</span><textarea value={description} onChange={(e) => setDescription(e.target.value)} className="input min-h-[72px]" /></label>
        <label className="block">
          <span className="label">{type === 'video' ? 'Link video (YouTube, dll.)' : 'Link dokumen'}</span>
          <input value={url} onChange={(e) => setUrl(e.target.value)} className="input" placeholder="https://…" />
        </label>
        <div className="text-center text-xs font-semibold text-brand-muted">atau</div>
        <label className="block">
          <span className="label">Unggah berkas</span>
          <input type="file" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="block w-full text-sm text-brand-muted file:mr-3 file:rounded-lg file:border-0 file:bg-brand-primary-tint file:px-3 file:py-2 file:font-semibold file:text-brand-primary" />
        </label>
        <label className="flex items-center gap-2 text-sm font-semibold text-brand-ink">
          <input type="checkbox" checked={required} onChange={(e) => setRequired(e.target.checked)} className="h-4 w-4 accent-brand-primary" /> Wajib diselesaikan
        </label>
        {err && <p className="text-sm font-medium text-brand-primary">{err}</p>}
        <button onClick={save} disabled={busy || !title.trim()} className="btn-primary w-full">{busy ? 'Menyimpan…' : 'Simpan materi'}</button>
      </div>
    </Modal>
  )
}
