// Tahu Susu Antapani brand marks — red circle, crown, white wordmark.
const PRIMARY = '#E23B2E'
const FONT = "'Plus Jakarta Sans', system-ui, sans-serif"

// Full circular logo: crown + wordmark + tagline. Used large (login / splash).
export function BrandBadge({ size = 104 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 512 512" role="img" aria-label="Tahu Susu Antapani">
      <circle cx="256" cy="256" r="256" fill={PRIMARY} />
      <g fill="#fff">
        <path d="M198 172 L186 116 L227 148 L256 104 L285 148 L326 116 L314 172 Z" />
        <circle cx="186" cy="110" r="10" />
        <circle cx="256" cy="98" r="10" />
        <circle cx="326" cy="110" r="10" />
        <text x="256" y="262" textAnchor="middle" fontFamily={FONT} fontWeight="800" fontSize="92" textLength="400" lengthAdjust="spacingAndGlyphs">TAHU SUSU</text>
        <text x="256" y="348" textAnchor="middle" fontFamily={FONT} fontWeight="800" fontSize="92" textLength="400" lengthAdjust="spacingAndGlyphs">ANTAPANI</text>
        <text x="256" y="402" textAnchor="middle" fontFamily={FONT} fontWeight="700" fontSize="30" textLength="300" lengthAdjust="spacingAndGlyphs">HANGAT · LEMBUT · ENAK</text>
      </g>
    </svg>
  )
}

// Compact circular mark: crown + TSA. Used in app chrome (headers / footers).
export function BrandMark({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <circle cx="32" cy="32" r="32" fill={PRIMARY} />
      <g fill="#fff">
        <path d="M22 28 L19.4 17.5 L26 23 L32 14.5 L38 23 L44.6 17.5 L42 28 Z" />
        <circle cx="19.4" cy="16.5" r="1.8" />
        <circle cx="32" cy="13.5" r="1.8" />
        <circle cx="44.6" cy="16.5" r="1.8" />
        <text x="32" y="47" textAnchor="middle" fontFamily={FONT} fontWeight="800" fontSize="19" letterSpacing="-0.5">TSA</text>
      </g>
    </svg>
  )
}

// Mark + "TSA Sales" wordmark lockup used in headers and the splash screen.
export function Logo({ size = 'md', light = false }: { size?: 'sm' | 'md' | 'lg'; light?: boolean }) {
  const text = size === 'lg' ? 'text-2xl' : size === 'sm' ? 'text-base' : 'text-xl'
  const box = size === 'lg' ? 36 : size === 'sm' ? 24 : 30
  return (
    <span className="inline-flex items-center gap-2 font-extrabold tracking-tight">
      <BrandMark size={box} />
      <span className={text}>
        <span className={light ? 'text-white' : 'text-brand-ink'}>TSA</span>
        <span className={`ml-1 font-medium ${light ? 'text-white/70' : 'text-brand-muted'}`}>Sales</span>
      </span>
    </span>
  )
}
