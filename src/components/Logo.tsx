// TSA wordmark with a tofu-block glyph. "TSA" bold + "Sales" light.
export function Logo({ size = 'md', light = false }: { size?: 'sm' | 'md' | 'lg'; light?: boolean }) {
  const text = size === 'lg' ? 'text-2xl' : size === 'sm' ? 'text-base' : 'text-xl'
  const box = size === 'lg' ? 36 : size === 'sm' ? 24 : 30
  return (
    <span className="inline-flex items-center gap-2 font-extrabold tracking-tight">
      <TofuMark size={box} />
      <span className={text}>
        <span className={light ? 'text-white' : 'text-brand-ink'}>TSA</span>
        <span className={`ml-1 font-medium ${light ? 'text-white/70' : 'text-brand-muted'}`}>Sales</span>
      </span>
    </span>
  )
}

export function TofuMark({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect x="2" y="2" width="28" height="28" rx="8" fill="#C8362A" />
      {/* tofu block */}
      <rect x="9" y="11" width="14" height="11" rx="2" fill="#FBF7EF" />
      <rect x="9" y="11" width="14" height="4" rx="2" fill="#E8A317" />
      <circle cx="13" cy="18" r="1.1" fill="#C8362A" />
      <circle cx="19" cy="18" r="1.1" fill="#C8362A" />
    </svg>
  )
}
