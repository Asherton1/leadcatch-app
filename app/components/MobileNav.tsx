'use client'

import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import Link from 'next/link'

export default function MobileNav() {
  const [open, setOpen] = useState(false)
  const path = usePathname()
  const [section, expand] = useState('')
  const [fly, show] = useState('')
  const [pinned, pin] = useState('')
  useEffect(() => {
    if (!open) expand('')
  }, [open])
  useEffect(() => {
    show('')
    pin('')
  }, [path])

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
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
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
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(apply)
    }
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
  useEffect(() => {
    setOpen(false)
  }, [path])

  const isActive = (href: string) => {
    if (href === '/#pricing') return false
    return path === href || path.startsWith(href + '/')
  }

  const group = (label: string, items: string[][], mobile = false) => {
    const active = items.some(([url]) => isActive(url))
    const on = mobile ? section === label : fly === label
    const key = (mobile ? 'mobile-' : 'desktop-') + label
    const links = items.map(([url, name]) => (
      <Link
        key={url}
        href={url}
        tabIndex={on ? 0 : -1}
        className={
          mobile
            ? isActive(url)
              ? 'mobile-link-active'
              : ''
            : 'nav-dropdown-item'
        }
        style={mobile ? { paddingLeft: '2.5rem' } : undefined}
        onClick={() => {
          show('')
          pin('')
        }}
      >
        {name}
      </Link>
    ))
    if (mobile)
      return (
        <div>
          <button
            className="rc-mtoggle"
            aria-expanded={on}
            aria-controls={key}
            onClick={(e) => {
              e.stopPropagation()
              expand(on ? '' : label)
            }}
          >
            <span style={{ color: on || active ? '#ff804e' : '#ccc' }}>
              {label}
            </span>
            <span aria-hidden="true">+</span>
          </button>
          <div
            className="nav-submenu"
            id={key}
            aria-hidden={!on}
            style={{
              maxHeight: on ? '310px' : '0',
              opacity: on ? 1 : 0,
              overflow: 'hidden',
              transition:
                'max-height .48s cubic-bezier(.22,.8,.2,1),opacity .35s',
            }}
          >
            {links}
          </div>
        </div>
      )
    const close = () => {
      show('')
      pin('')
    }
    return (
      <div
        className="nav-dropdown-wrapper rc-menu"
        onPointerEnter={(e) => {
          if (e.pointerType === 'mouse') {
            show(label)
            pin('')
          }
        }}
        onPointerLeave={(e) => {
          if (e.pointerType === 'mouse') close()
        }}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node)) close()
        }}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            close()
            e.currentTarget.querySelector('button')?.focus()
          }
        }}
      >
        <button
          type="button"
          className={'nav-link rc-toggle' + (active ? ' nav-active' : '')}
          aria-expanded={on}
          aria-controls={key}
          onClick={() => {
            if (pinned === label) close()
            else {
              show(label)
              pin(label)
            }
          }}
        >
          {label}
          <svg
            width="10"
            height="10"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>
        <div className="nav-dropdown-menu" id={key} aria-hidden={!on}>
          {links}
        </div>
      </div>
    )
  }
  const company = [
    ['/why-us', 'Why ReCapture'],
    ['/about', 'About Us'],
  ]
  const prices = [
    ['/pricing', 'Plans & pricing'],
    ['/enterprise', 'Multi-location'],
  ]
  const resources = [
    ['/faq', 'FAQ'],
    ['/calculator', 'ROI Estimator'],
    ['/form-audit', 'Free Form Audit'],
    ['/contact', 'Contact'],
  ]
  return (
    <>
      <div className="nav-desktop">
        {group('Discover', company)}
        <Link
          data-label="How It Works"
          href="/how-it-works"
          className={
            isActive('/how-it-works') ? 'nav-link nav-active' : 'nav-link'
          }
        >
          How It Works
        </Link>
        <Link
          data-label="Dashboard"
          href="/dashboard-tour"
          className={
            isActive('/dashboard-tour') ? 'nav-link nav-active' : 'nav-link'
          }
        >
          Dashboard
        </Link>
        <Link
          href="/demo"
          className={isActive('/demo') ? 'nav-link nav-active' : 'nav-link'}
          style={{ display: 'inline-flex', alignItems: 'center', gap: '7px' }}
        >
          <span className="live-demo-dot" />
          Live Demo
        </Link>
        {group('Pricing', prices)}
        <Link
          data-label="Insights"
          href="/blog"
          className={isActive('/blog') ? 'nav-link nav-active' : 'nav-link'}
        >
          Insights
        </Link>

        <Link
          data-label="Consulting"
          href="/paid-media"
          className={
            isActive('/paid-media') ? 'nav-link nav-active' : 'nav-link'
          }
        >
          Consulting
        </Link>
        {group('Resources', [
          ...resources.slice(0, 3),
          ['/integrations', 'Integrations'],
          resources[3],
        ])}
        <a href="tel:+18886060630" className="nav-phone">
          (888) 606-0630
        </a>
        <Link href="/login" className="nav-login">
          Login
        </Link>
        <Link href="/start-trial" className="nav-cta">
          Start free trial
        </Link>
      </div>

      <button
        className="nav-hamburger"
        onClick={() => setOpen(!open)}
        aria-label={open ? 'Close menu' : 'Menu'}
        aria-expanded={open}
        aria-controls="nav-mobile-menu"
      >
        <span
          style={{
            display: 'block',
            width: '20px',
            height: '2px',
            background: open ? '#ff6b35' : '#888',
            transition: 'all 0.3s',
            transform: open ? 'rotate(45deg) translate(4px, 4px)' : 'none',
          }}
        />
        <span
          style={{
            display: 'block',
            width: '20px',
            height: '2px',
            background: open ? 'transparent' : '#888',
            transition: 'all 0.3s',
          }}
        />
        <span
          style={{
            display: 'block',
            width: '20px',
            height: '2px',
            background: open ? '#ff6b35' : '#888',
            transition: 'all 0.3s',
            transform: open ? 'rotate(-45deg) translate(4px, -4px)' : 'none',
          }}
        />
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
          transition:
            'opacity 0.25s ease, transform 0.25s ease, visibility 0.25s',
          pointerEvents: open ? 'auto' : 'none',
        }}
      >
        <div style={{ padding: '1rem 0' }} onClick={() => setOpen(false)}>
          {group('Discover', company, true)}
          <Link
            href="/how-it-works"
            className={isActive('/how-it-works') ? 'mobile-link-active' : ''}
          >
            How It Works
          </Link>
          <Link
            href="/dashboard-tour"
            className={isActive('/dashboard-tour') ? 'mobile-link-active' : ''}
          >
            Dashboard
          </Link>
          <Link
            href="/demo"
            className={isActive('/demo') ? 'mobile-link-active' : ''}
          >
            <span
              className="live-demo-dot"
              style={{ marginRight: '9px', verticalAlign: 'middle' }}
            />
            Live Demo
          </Link>
          <Link
            href="/integrations"
            className={isActive('/integrations') ? 'mobile-link-active' : ''}
          >
            Integrations
          </Link>
          {group('Pricing', prices, true)}
          <Link
            href="/blog"
            className={isActive('/blog') ? 'mobile-link-active' : ''}
          >
            Insights
          </Link>

          <Link
            href="/paid-media"
            className={isActive('/paid-media') ? 'mobile-link-active' : ''}
          >
            Consulting
          </Link>
          {group('Resources', resources, true)}
          <Link href="/login" className="mobile-login">
            Login
          </Link>
          <Link href="/start-trial" className="nav-mobile-cta">
            Start your 7-day free trial
          </Link>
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
          0%,
          100% {
            opacity: 1;
            transform: scale(1);
          }
          50% {
            opacity: 0.45;
            transform: scale(0.82);
          }
        }
      `}</style>
      <style>{`
.nav-desktop .rc-menu button.rc-toggle{display:inline-flex;align-items:center;gap:5px;background:none;cursor:pointer;border:0;font-family:inherit;padding-inline:0}
.rc-toggle svg,.rc-mtoggle span:last-child{transition:transform .4s}
.rc-toggle[aria-expanded=true] svg{transform:rotate(180deg)}
.nav-desktop .rc-menu .nav-dropdown-menu{transition:opacity .3s,transform .4s cubic-bezier(.2,.8,.2,1),visibility .3s;background:linear-gradient(150deg,#242326,#111113);border:1px solid #ffffff23;border-radius:13px;min-width:202px;overflow:hidden}
.nav-desktop .rc-menu .nav-dropdown-menu[aria-hidden=true]{opacity:0!important;visibility:hidden!important;pointer-events:none!important;transform:translate(-50%,9px)!important}
.nav-desktop .rc-menu .nav-dropdown-menu[aria-hidden=false]{opacity:1!important;visibility:visible!important;pointer-events:auto!important;transform:translate(-50%,0)!important}
.nav-desktop .rc-menu .nav-dropdown-item{font-size:14px;color:#ddd;padding:12px 19px;transition:background .3s,color .3s,padding .3s}
.nav-desktop .rc-menu .nav-dropdown-item:is(:hover,:focus-visible){padding-left:24px;color:#ffa06b;background:#ff732012}
.nav-mobile-menu .rc-mtoggle{display:flex;width:100%;justify-content:space-between;align-items:center;padding:.875rem 2rem;border:none;background:none;font:inherit;font-size:.95rem;font-weight:500;cursor:pointer}
.rc-mtoggle span:last-child{font-size:18px;color:#999}
.rc-mtoggle[aria-expanded=true] span:last-child{transform:rotate(45deg);color:#ff804e}
@media(min-width:1159px) and (max-width:1300px){body .nav-desktop{gap:clamp(10px,calc(6.7vw - 68px),18px)!important}body .nav-desktop .nav-link{white-space:nowrap}body .nav-desktop>*{flex:none}}
@media(min-width:1159px) and (max-width:1210px){body .nav-desktop .nav-link,body .nav-desktop .nav-phone{font-size:13px!important}body .nav-desktop .nav-cta{padding-inline:13px!important}body .nav-desktop .nav-login{padding-inline:10px!important}}

`}</style>
    </>
  )
}
