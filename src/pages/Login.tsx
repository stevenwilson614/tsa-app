import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { BrandBadge, BrandMark } from '../components/Logo'
import { Icon } from '../components/Icon'

interface OutletLite {
  name: string
  slug: string
}

export function Login() {
  const { loginOutlet, loginCode, loginOwner } = useAuth()
  const [mode, setMode] = useState<'worker' | 'owner'>('worker')
  const [outlets, setOutlets] = useState<OutletLite[]>([])
  const [outlet, setOutlet] = useState<OutletLite | null>(null)
  const [codeLogin, setCodeLogin] = useState(false)
  const [pin, setPin] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    supabase
      .from('outlets')
      .select('name,slug')
      .eq('active', true)
      .order('name')
      .then(({ data }) => setOutlets((data as OutletLite[]) ?? []))
  }, [])

  async function submit(fullPin: string) {
    setBusy(true)
    setError('')
    try {
      if (mode === 'owner') await loginOwner(fullPin)
      else if (codeLogin) await loginCode(fullPin)
      else if (outlet) await loginOutlet(outlet.slug, fullPin)
    } catch (e) {
      setError((e as Error).message)
      setPin('')
    } finally {
      setBusy(false)
    }
  }

  function press(d: string) {
    if (busy) return
    const next = (pin + d).slice(0, 4)
    setPin(next)
    setError('')
    if (next.length === 4) submit(next)
  }

  const showPad = mode === 'owner' || codeLogin || !!outlet
  const title = mode === 'owner'
    ? 'Masuk sebagai Pemilik'
    : codeLogin
      ? 'Masuk dengan kode'
      : outlet
        ? outlet.name
        : 'Pilih outlet kamu'

  return (
    <div className="flex min-h-[100svh] flex-col bg-brand-bg">
      {/* Brand banner */}
      <div className="bg-brand-primary px-6 pb-9 pt-12 text-center text-white">
        <span className="mx-auto grid h-28 w-28 place-items-center rounded-full bg-white shadow-card">
          <BrandBadge size={104} />
        </span>
        <h1 className="mt-5 text-2xl font-extrabold leading-tight">Lapor penjualan tahu,<br />pantau progres tim.</h1>
        <p className="mt-2 text-xs font-semibold uppercase tracking-[0.2em] text-white/70">Hangat · Lembut · Enak</p>
      </div>

      <div className="mx-auto -mt-5 w-full max-w-md flex-1 px-5">
        <div className="card p-5">
          {/* Mode tabs */}
          <div className="mb-5 grid grid-cols-2 gap-1 rounded-xl bg-brand-bg p-1">
            {(['worker', 'owner'] as const).map((m) => (
              <button
                key={m}
                onClick={() => { setMode(m); setOutlet(null); setCodeLogin(false); setPin(''); setError('') }}
                className={`rounded-lg py-2 text-sm font-bold transition ${
                  mode === m ? 'bg-brand-surface text-brand-primary shadow-card' : 'text-brand-muted'
                }`}
              >
                {m === 'worker' ? 'Pekerja' : 'Pemilik'}
              </button>
            ))}
          </div>

          <p className="mb-3 text-center text-sm font-semibold text-brand-ink">{title}</p>

          {/* Worker outlet picker */}
          {mode === 'worker' && !outlet && !codeLogin && (
            <div className="grid gap-2">
              {outlets.length === 0 && <p className="py-6 text-center text-sm text-brand-muted">Memuat outlet…</p>}
              {outlets.map((o) => (
                <button
                  key={o.slug}
                  onClick={() => { setOutlet(o); setPin('') }}
                  className="flex items-center justify-between rounded-xl border border-brand-border px-4 py-3 text-left font-semibold text-brand-ink transition hover:border-brand-primary hover:bg-brand-primary-tint"
                >
                  <span className="flex items-center gap-3"><Icon name="store" size={18} className="text-brand-muted" />{o.name}</span>
                  <Icon name="chevronRight" size={18} className="text-brand-muted" />
                </button>
              ))}
              <button
                onClick={() => { setCodeLogin(true); setPin(''); setError('') }}
                className="mt-1 flex items-center justify-center gap-2 rounded-xl border border-dashed border-brand-border px-4 py-3 text-sm font-semibold text-brand-muted transition hover:border-brand-primary hover:text-brand-primary"
              >
                <Icon name="users" size={16} /> Punya kode pribadi? Masuk di sini
              </button>
            </div>
          )}

          {/* PIN pad */}
          {showPad && (
            <div>
              {mode === 'worker' && (outlet || codeLogin) && (
                <button onClick={() => { setOutlet(null); setCodeLogin(false); setPin('') }} className="mb-3 text-sm font-semibold text-brand-primary">
                  ← {codeLogin ? 'Kembali' : 'Ganti outlet'}
                </button>
              )}
              <div className="mb-4 flex justify-center gap-3">
                {[0, 1, 2, 3].map((i) => (
                  <span key={i} className={`h-4 w-4 rounded-full border-2 transition ${pin.length > i ? 'border-brand-primary bg-brand-primary' : 'border-brand-border'}`} />
                ))}
              </div>
              {error && <p className="mb-3 text-center text-sm font-medium text-brand-primary">{error}</p>}
              <div className="grid grid-cols-3 gap-2">
                {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
                  <PadKey key={d} onClick={() => press(d)} disabled={busy}>{d}</PadKey>
                ))}
                <div />
                <PadKey onClick={() => press('0')} disabled={busy}>0</PadKey>
                <PadKey onClick={() => setPin(pin.slice(0, -1))} disabled={busy} aria-label="Hapus">
                  <Icon name="x" size={20} />
                </PadKey>
              </div>
              <p className="mt-4 text-center text-xs text-brand-muted">{codeLogin ? 'Masukkan kode kamu' : 'Masukkan 4 digit PIN'}</p>
            </div>
          )}
        </div>

        <div className="mt-6 flex items-center justify-center gap-2 pb-8 text-xs text-brand-muted">
          <BrandMark size={16} /> TSA Sales · MVP
        </div>
      </div>
    </div>
  )
}

function PadKey({ children, onClick, disabled, ...rest }: { children: React.ReactNode; onClick: () => void; disabled?: boolean } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="grid h-14 place-items-center rounded-xl bg-brand-bg text-xl font-bold text-brand-ink transition active:scale-95 active:bg-brand-primary-tint disabled:opacity-50"
      {...rest}
    >
      {children}
    </button>
  )
}
