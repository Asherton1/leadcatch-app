'use client'

import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import Link from 'next/link'

export default function MobileNav() {
  const [open, setOpen] = useState(false)
  const [toolsOpen, setToolsOpen] = useState(false)
  const [priceOpen, setPriceOpen] = useState(false)
  const path = usePathname()

  // The panel is fixed to the viewport, so the page behind it has to
  // stop moving. Without this, scrolling with the menu open dragged the
  // nav bar off the top of the screen and the close button with it.
  useEffect(() => {
    if (!open) return
    // The scroller on these pages is documentElement, not body, so
    // locking body alone leaves the page free to move underneath.
    const root = document.documentElement
    const prevRoot = root.style.overflow
    const prevBody = document.body.style.overflow
    root.style.overflow = 'hidden'
    document.body.style.overflow = 'hidden'

    // overflow:hidden on the root turns off position:sticky, and the
    // nav is sticky on phones. Without this the nav dropped back to its
    // place in the document, which on a page you have scrolled is far
    // above the viewport, and it took the menu panel with it: the
    // header vanished and nothing responded, because the page was
    // locked and could not be scrolled back up to reach either.
    // Reported on Chrome Android, reproduced at scrollY 2500 with the
    // nav landing at -2500.
    const nav = document.querySelector('.lc-nav')
    nav?.classList.add('is-menu-open')

    // Not position:fixed on body, which is the stronger lock: this page
    // is full of GSAP pins and taking body out of flow mid-scroll makes
    // them jump. overflow:hidden stops a thumb without moving anything.
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    window.addEventListener('keydown', onKey)
    return () => {
      root.style.overflow = prevRoot
      document.body.style.overflow = prevBody
      nav?.classList.remove('is-menu-open')
      window.removeEventListener('keydown', onKey)
    }
  }, [open])

  // On phones the nav was position:relative, so it scrolled off the top
  // and reaching the menu again meant scrolling the whole page back up.
  // The CSS makes it sticky; this marks it once you are past the first
  // screen so it can sit at 50px for the rest of the page instead of 73.
  //
  // Never compact while the menu is open: the panel's height is
  // calc(100dvh - var(--nav-h)), and a shorter bar would leave it short
  // of the bottom of the screen.
  useEffect(() => {
    const nav = document.querySelector('.lc-nav')
    if (!nav) return
    let frame = 0
    const apply = () => {
      frame = 0
      nav.classList.toggle('is-scrolled', window.scrollY > 64 && !open)
    }
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(apply) }
    apply()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      if (frame) cancelAnimationFrame(frame)
      nav.classList.remove('is-scrolled')
    }
  }, [open, path])

  // A route change closes it. Next keeps the component mounted between
  // pages, so without this the menu stays open over the new page.
  useEffect(() => { setOpen(false) }, [path])

  const isActive = (href: string) => {
    if (href === '/#pricing') return false
    return path === href || path.startsWith(href + '/')
  }

  return (
    <>
      <div className="nav-desktop">
        <Link data-label="About Us" href="/about" className={isActive('/about') ? 'nav-link nav-active' : 'nav-link'}>About Us</Link>
        <Link data-label="Why Us" href="/why-us" className={isActive('/why-us') ? 'nav-link nav-active' : 'nav-link'}>Why Us</Link>
        <Link data-label="How It Works" href="/how-it-works" className={isActive('/how-it-works') ? 'nav-link nav-active' : 'nav-link'}>How It Works</Link>
        <Link href="/demo" className={isActive('/demo') ? 'nav-link nav-active' : 'nav-link'} style={{ display: 'inline-flex', alignItems: 'center', gap: '7px' }}><span className="live-demo-dot" />Live Demo</Link>
        <div className="nav-dropdown-wrapper">
          <span className={(isActive('/pricing') || isActive('/enterprise')) ? 'nav-link nav-active' : 'nav-link'} style={{ cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>Pricing <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9"/></svg></span>
          <div className="nav-dropdown-menu">
            <Link href="/pricing" className="nav-dropdown-item">Plans &amp; pricing</Link>
            <Link href="/enterprise" className="nav-dropdown-item">Multi-location</Link>
          </div>
        </div>
        <Link data-label="Insights" href="/blog" className={isActive('/blog') ? 'nav-link nav-active' : 'nav-link'}>Insights</Link>
        <div className="nav-dropdown-wrapper">
          <span className="nav-link" style={{ cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>Resources <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9"/></svg></span>
          <div className="nav-dropdown-menu">
            <Link href="/faq" className="nav-dropdown-item">FAQ</Link>
            <Link href="/calculator" className="nav-dropdown-item">ROI Estimator</Link>
            <Link href="/form-audit" className="nav-dropdown-item">Free Form Audit</Link>
            <Link href="/contact" className="nav-dropdown-item">Contact</Link>
          </div>
        </div>
        {/* Last in the group on purpose. The consulting is the second
            conversation, not an alternative to the first, so a visitor
            still working out what ReCapture is does not meet it mid-decision. */}
        <Link data-label="Consulting" href="/paid-media" className={isActive('/paid-media') ? 'nav-link nav-active' : 'nav-link'}>Consulting</Link>
        <a href="tel:+18886060630" className="nav-phone">(888) 606-0630</a>
        <Link href="/login" className="nav-login">Login</Link>
        <Link href="/start-trial" className="nav-cta">Start free trial</Link>
      </div>

      <button
        className="nav-hamburger"
        onClick={() => setOpen(!open)}
        aria-label={open ? 'Close menu' : 'Menu'}
        aria-expanded={open}
        aria-controls="nav-mobile-menu"
      >
        <span style={{ display: 'block', width: '20px', height: '2px', background: open ? '#ff6b35' : '#888', transition: 'all 0.3s', transform: open ? 'rotate(45deg) translate(4px, 4px)' : 'none' }} />
        <span style={{ display: 'block', width: '20px', height: '2px', background: open ? 'transparent' : '#888', transition: 'all 0.3s' }} />
        <span style={{ display: 'block', width: '20px', height: '2px', background: open ? '#ff6b35' : '#888', transition: 'all 0.3s', transform: open ? 'rotate(-45deg) translate(4px, -4px)' : 'none' }} />
      </button>

      <div
        id="nav-mobile-menu"
        className="nav-mobile-menu"
        style={{
          // No max-height animation any more: the panel is pinned top
          // and bottom, and a fixed 800px cap would have clipped the
          // links on a taller phone.
          opacity: open ? 1 : 0,
          visibility: open ? 'visible' : 'hidden',
          transform: open ? 'none' : 'translateY(-8px)',
          transition: 'opacity 0.25s ease, transform 0.25s ease, visibility 0.25s',
          pointerEvents: open ? 'auto' : 'none',
        }}
      >
        <div style={{ padding: '1rem 0' }} onClick={() => setOpen(false)}>
          <Link href="/about" className={isActive('/about') ? 'mobile-link-active' : ''}>About</Link>
          <Link href="/why-us" className={isActive('/why-us') ? 'mobile-link-active' : ''}>Why Us</Link>
          <Link href="/how-it-works" className={isActive('/how-it-works') ? 'mobile-link-active' : ''}>How It Works</Link>
          <Link href="/dashboard-tour" className={isActive('/dashboard-tour') ? 'mobile-link-active' : ''}>Dashboard</Link>
          <Link href="/demo" className={isActive('/demo') ? 'mobile-link-active' : ''}><span className="live-demo-dot" style={{ marginRight: '9px', verticalAlign: 'middle' }} />Live Demo</Link>
          <Link href="/integrations" className={isActive('/integrations') ? 'mobile-link-active' : ''}>Integrations</Link>
          <div>
            <button
              onClick={(e) => { e.stopPropagation(); setPriceOpen(!priceOpen) }}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                padding: '0.875rem 2rem',
                margin: 0,
              }}
            >
              <span style={{ color: priceOpen ? '#ff6b35' : '#ccc', fontSize: '0.95rem', fontWeight: 500, transition: 'color 0.3s' }}>Pricing</span>
              <span style={{ color: priceOpen ? '#ff6b35' : '#85858d', fontSize: '1.1rem', transition: 'transform 0.3s, color 0.3s', transform: priceOpen ? 'rotate(45deg)' : 'none' }}>+</span>
            </button>
            <div className="nav-submenu" style={{
              maxHeight: priceOpen ? '200px' : '0',
              opacity: priceOpen ? 1 : 0,
              overflow: 'hidden',
              transition: 'max-height 0.3s ease, opacity 0.2s ease',
            }}>
              <Link href="/pricing" className={isActive('/pricing') ? 'mobile-link-active' : ''} style={{ paddingLeft: '2.5rem' }}>Plans &amp; pricing</Link>
              <Link href="/enterprise" className={isActive('/enterprise') ? 'mobile-link-active' : ''} style={{ paddingLeft: '2.5rem' }}>Multi-location</Link>
            </div>
          </div>
          <Link href="/blog" className={isActive('/blog') ? 'mobile-link-active' : ''}>Insights</Link>
          {/* No border-top here: "Insights" above already draws a
              border-bottom, and the two landed 4px apart as a visible
              double rule. The Pricing group above has none either. */}
          <div>
            <button
              onClick={(e) => { e.stopPropagation(); setToolsOpen(!toolsOpen) }}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                padding: '0.875rem 2rem',
                margin: 0,
              }}
            >
              <span style={{ color: toolsOpen ? '#ff6b35' : '#ccc', fontSize: '0.95rem', fontWeight: 500, transition: 'color 0.3s' }}>Resources</span>
              <span style={{ color: toolsOpen ? '#ff6b35' : '#85858d', fontSize: '1.1rem', transition: 'transform 0.3s, color 0.3s', transform: toolsOpen ? 'rotate(45deg)' : 'none' }}>+</span>
            </button>
            <div className="nav-submenu" style={{
              maxHeight: toolsOpen ? '200px' : '0',
              opacity: toolsOpen ? 1 : 0,
              overflow: 'hidden',
              transition: 'max-height 0.3s ease, opacity 0.2s ease',
            }}>
              <Link href="/faq" className={isActive('/faq') ? 'mobile-link-active' : ''} style={{ paddingLeft: '2.5rem' }}>FAQ</Link>
              <Link href="/calculator" className={isActive('/calculator') ? 'mobile-link-active' : ''} style={{ paddingLeft: '2.5rem' }}>ROI Estimator</Link>
              <Link href="/form-audit" className={isActive('/form-audit') ? 'mobile-link-active' : ''} style={{ paddingLeft: '2.5rem' }}>Free Form Audit</Link>
              <Link href="/contact" className={isActive('/contact') ? 'mobile-link-active' : ''} style={{ paddingLeft: '2.5rem' }}>Contact</Link>
            </div>
          </div>
          <Link href="/paid-media" className={isActive('/paid-media') ? 'mobile-link-active' : ''}>Consulting</Link>
          <Link href="/login" className="mobile-login">Login</Link>
          <Link href="/start-trial" className="nav-mobile-cta">Start your 7-day free trial</Link>
        </div>
      </div>
    <style jsx>{`
        .live-demo-dot {
          display: inline-block;
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: #ff6b35;
          box-shadow: 0 0 8px rgba(255, 107, 53, 0.7);
          animation: liveDemoPulse 1.4s ease-in-out infinite;
          flex-shrink: 0;
        }
        @keyframes liveDemoPulse {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.45; transform: scale(0.82); }
        }
      `}</style>
    <style jsx>{`
        .live-demo-dot {
          display: inline-block;
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: #ff6b35;
          box-shadow: 0 0 8px rgba(255, 107, 53, 0.7);
          animation: liveDemoPulse 1.4s ease-in-out infinite;
          flex-shrink: 0;
        }
        @keyframes liveDemoPulse {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.45; transform: scale(0.82); }
        }
      `}</style>
    </>
  )
}
