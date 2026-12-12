interface LogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl'
  className?: string
}

const SIZES: Record<NonNullable<LogoProps['size']>, { plus: number; text: string; gap: string }> = {
  sm: { plus: 16, text: '0.9rem', gap: '0.25rem' },
  md: { plus: 22, text: '1.1rem', gap: '0.3rem' },
  lg: { plus: 28, text: '1.4rem', gap: '0.35rem' },
  xl: { plus: 40, text: '2rem', gap: '0.45rem' },
}

export default function Logo({ size = 'md', className = '' }: LogoProps) {
  const s = SIZES[size]
  return (
    <span
      className={`recapture-logo ${className}`}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: s.gap,
        fontFamily: "var(--font-geist-sans), -apple-system, BlinkMacSystemFont, sans-serif",
        fontWeight: 700,
        lineHeight: 1,
        whiteSpace: 'nowrap',
        userSelect: 'none',
      }}
      aria-label="ReCapture"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        width={s.plus}
        height={s.plus}
        aria-hidden="true"
        style={{ flexShrink: 0 }}
      >
        <path
          d="M12 4v16M4 12h16"
          stroke="var(--db-brand, #ff6b35)"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
      </svg>
      <span style={{ fontSize: s.text, letterSpacing: '-0.015em' }}>
        {/* Inline, so no stylesheet could reach it: on the light dashboard
            the wordmark rendered as "Capture" with the Re invisible. The
            fallback keeps every other page exactly as it was. */}
        <span style={{ color: 'var(--logo-ink, #fff)' }}>Re</span>
        <span style={{ color: 'var(--logo-brand-ink, #ff6b35)' }}>Capture</span>
      </span>
    </span>
  )
}
