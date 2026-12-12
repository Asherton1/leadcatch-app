'use client'

import { useEffect, useState } from 'react'

type Theme = 'dark' | 'light'

/**
 * The dashboard is the one surface people sit in front of for an hour at a
 * time, so it is the one that has to suit the room they are sitting in.
 *
 * The choice is stored per browser and applied before first paint by the
 * script in the dashboard layout, so the page never flashes the wrong
 * theme. Until somebody chooses, the operating system decides.
 */
export default function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>('dark')

  useEffect(() => {
    const el = document.documentElement
    const current = el.dataset.theme === 'light' ? 'light' : 'dark'
    setTheme(current)
  }, [])

  const apply = (next: Theme) => {
    setTheme(next)
    document.documentElement.dataset.theme = next
    try { localStorage.setItem('recapture-theme', next) } catch {}
  }

  return (
    <button
      type="button"
      className="db-theme-toggle"
      onClick={() => apply(theme === 'dark' ? 'light' : 'dark')}
      aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
      title={theme === 'dark' ? 'Light' : 'Dark'}
    >
      <span className="db-theme-track" aria-hidden="true">
        <span className="db-theme-thumb">
          {theme === 'dark' ? (
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
            </svg>
          ) : (
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="4.2" />
              <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
            </svg>
          )}
        </span>
      </span>
    </button>
  )
}
