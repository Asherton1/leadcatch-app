import Link from 'next/link'
import SignalStack from './components/SignalStack'
import EveningReplay from './components/EveningReplay'
import {Benchmark,BreakEven,Threads} from './components/SignalDetails'
import Logo from './components/Logo'
import MobileNav from './components/MobileNav'
import ScrollReveal from './components/ScrollReveal'
import Spotlight from './components/Spotlight'
import RecoverySequence from './components/RecoverySequence'
import LiveCaptureDemo from './components/LiveCaptureDemo'
import LedgerFeed from './components/LedgerFeed'
import RecoveryShowcase from './RecoveryShowcase'
import FeatureStudio from './components/FeatureStudio'
import StepsFlow from './components/StepsFlow'
import IndustryDrawers from './components/IndustryDrawers'
import IntegrationMarquee from './components/IntegrationMarquee'
import TestimonialSpotlight from './components/TestimonialSpotlight'
import Footer from './components/Footer'
import './landing.css'
import './landing-polish.css'
import './direction.css'
import './direction-components.css'
import './signal-home.css'

export const metadata = {
  title: 'ReCapture | Catch the Inquiries That Never Get Submitted',
  description: 'Recapture every high-value lead that almost got away. The recovery layer for high-ticket service businesses.',
}

export default function LandingPage() {
  return (
    <div className="landing dir">
      <ScrollReveal />
      <Spotlight />

      <nav className="lc-nav">
        <Link href="/" style={{ display: 'flex', alignItems: 'center', textDecoration: 'none' }}>
          <Logo />
        </Link>
        <MobileNav />
      </nav>

      <div id="rc-home" className="dir-stage signal-home">
      <style>{`
#rc-home .ts-card{padding-bottom:94px!important}
#rc-home .ts-arrow{top:auto!important;bottom:24px!important;transform:none!important}
#rc-home .ts-prev{left:calc(50% - 50px)!important;right:auto!important}
#rc-home .ts-next{right:calc(50% - 50px)!important;left:auto!important}
#rc-home .st-actions svg{fill:currentColor;stroke:none}
@media(max-width:800px){
#rc-home .ts-wrap{padding-inline:0!important}
#rc-home .dir-sec.lcd{display:none!important}
}
/* Shared homepage styles. Keep the demo frame fixed while content changes. */
#rc-home{--rc-accent:#ff7645;--rc-line:#343436;--rc-copy:#b3b3bb;--rc-frame:24px;--rc-ease:cubic-bezier(.18,.78,.2,1);--rc-gutter:clamp(20px,4vw,54px)}
#rc-home :is(.dir-sec,.rpShow){padding-inline:var(--rc-gutter)}
#rc-home :is(.dir-eyebrow,.rseq-eyebrow,.dir-h2 em,.dir-final h2 em,.st-foot small,.dir-h1 em){color:var(--rc-accent)!important;font-style:normal}
#rc-home :is(.dir-h2,.dir-final h2,.rpShow h2,.rseq-title){text-wrap:balance;line-height:1.09!important;letter-spacing:-.058em!important}
#rc-home :is(.dir-sub,.dir-lede,.dir-price-note,.st-copy p,.rpCaption p,.dir-list,.dir-final p){color:var(--rc-copy);text-wrap:pretty;line-height:1.6}
#rc-home :is(.studio,.lcd-grid,.ts-card,.wins,.dir-window,.rpMovie){border:1px solid var(--rc-line);border-radius:var(--rc-frame)!important;background:linear-gradient(145deg,#1a1a1d,#0e0e10 67%);box-shadow:0 24px 62px #0005}
#rc-home :is(.sfl-card,.ind-card){border-radius:18px!important;border-color:var(--rc-line)}
#rc-home :is(.sfl-card,.ind-card):has(button[aria-expanded=true]){border-color:#ff764578;background-color:#1c1614}
#rc-home :is(.st-actions button,.ts-arrow){width:44px;height:44px;min-width:44px;min-height:44px;display:grid;place-items:center;border:1px solid #ffffff30!important;background:#1b1b1e!important;color:white;padding:0!important;border-radius:12px!important;line-height:1}
#rc-home :is(.st-actions button,.ts-arrow):hover{color:var(--rc-accent);border-color:var(--rc-accent)!important}
#rc-home :is(a,button,input):focus-visible{outline:2px solid #ff976d!important;outline-offset:3px}
#rc-home #feature-index{background:#111113;border-radius:0!important}
#rc-home #feature-index button{display:grid;grid-template-columns:22px minmax(0,1fr) 22px;align-items:center;gap:14px;text-align:left;padding:12px 22px!important;border-radius:0!important;box-shadow:none!important;background:transparent!important;color:var(--rc-copy);font-weight:520;letter-spacing:-.03em}
#rc-home #feature-index button+button{border-top:1px solid var(--rc-line)}
#rc-home #feature-index button span{grid-area:1/1;margin:0;font-variant-numeric:tabular-nums;font-size:11px;letter-spacing:.12em;font-weight:620}
#rc-home #feature-index button svg{grid-area:1/3;width:22px;height:22px}
#rc-home #feature-index button:hover{background:#1d1d20!important;color:white}
#rc-home #feature-index button[aria-pressed=true]{color:white;background:linear-gradient(100deg,#321f18,#201917)!important}
#rc-home #feature-index button[aria-pressed=true] :is(span,svg){color:var(--rc-accent)}
#rc-home :is(#feature-index,.rpChoices) button:focus-visible{outline-offset:-4px}
#rc-home .st-foot>div:first-child{min-width:0}
#rc-home .st-actions{flex:none;gap:6px}
#rc-home .st-stage{background-image:radial-gradient(ellipse at center,#ff682017,transparent 68%)}
#rc-home .dir-sec{scroll-margin-top:78px}
@keyframes rcEnter{from{opacity:0;transform:translate3d(0,16px,0) scale(.98)}to{opacity:1;transform:none}}
@keyframes rcExit{to{opacity:0;transform:translate3d(0,-12px,0) scale(.98)}}
@media(prefers-reduced-motion:no-preference){
#rc-home :is(.st-stage,.st-copy,.st-foot p,.ts-anim){animation:rcEnter .52s var(--rc-ease) both}
#rc-home .st-stage{animation-delay:.09s}
#rc-home .studio[data-switching=true] :is(.st-stage,.st-copy,.st-foot p){animation:rcExit .2s ease-in both}
#rc-home :is(.ind-card,.sfl-card,.st-actions button,.ts-arrow){transition:background-color .25s,border-color .25s,box-shadow .25s,transform .35s var(--rc-ease)}
#rc-home :is(.sfl-card,.ind-card):has(button[aria-expanded=true]) :is(.ind-drawer-inner,.sfl-body){animation:rcEnter .4s var(--rc-ease) both}
}
@media(max-width:800px){
#rc-home{--rc-frame:20px}
#rc-home :is(.dir-sec,.rpShow){padding-block:56px}
#rc-home :is(.dir-sec .dir-h2,.dir-final h2,.rpShow #rp-title){font-size:clamp(28px,8.7vw,42px)!important}
#rc-home #feature-index button{min-height:50px;padding:11px 16px!important;font-size:15px;gap:10px}
#rc-home .st-foot{gap:8px;padding:14px}
#rc-home .st-select{border-radius:0!important}
/* Keep homepage marketing copy centered when the layout stacks.
   Scope this to copy and controls so chats and dashboard data keep their layout. */
#rc-home :is(.dir-hero-inner,.dir-head,.rpCopy,.st-copy,.dir-pricing .dir-wrap>div:first-child,.dir-concierge-grid>div,.bench-graphic>p,.wins>small),
#rc-home :is(.dir-eyebrow,.dir-h1,.dir-h2,.dir-sub,.dir-lede,.dir-price,.dir-price-note,.rpCaption h3,.rpCaption p,.st-copy h3,.st-copy p){
  text-align:center;
  margin-inline:auto;
}
#rc-home :is(.dir-head,.dir-hero-inner,.rpCopy,.st-copy,.dir-concierge-grid>div){width:100%;min-width:0}
#rc-home :is(.dir-eyebrow,.dir-actions,.rpChoices,.dir-legend,.bench-line,.wins>p){justify-content:center}
#rc-home :is(.dir-legend,.dir-list){align-items:center;margin-inline:auto}
#rc-home .rpChoices button{text-align:center}
#rc-home .studio .st-select{display:grid;grid-template-columns:24px minmax(0,1fr) 24px;text-align:center;justify-items:center}
#rc-home .studio .st-select svg+svg{margin-inline:0}
#rc-home :is(.dir-sub,.dir-lede,.rpCaption p,.rpCaption h3,.st-copy p,.st-copy h3,.dir-price-note,.dir-list li){text-wrap:balance}
#rc-home .bench-line{flex-wrap:wrap;gap:14px}
#rc-home .ind-card.ind-active :is(.ind-trigger,.ind-drawer-body){align-items:center;text-align:center}
#rc-home .ind-card.ind-active :is(.ind-headline,.ind-value,.ind-drawer-body p,.ind-tag){text-align:center;margin-inline:auto}
#rc-home .dir-list li{display:block;text-align:center}
#rc-home .dir-list li::before{display:inline-block;vertical-align:middle;margin:0 8px 2px 0}
#rc-home .dir-concierge-grid{grid-template-columns:minmax(0,1fr)}
#rc-home .wins>small{display:block}
}
@media(max-width:540px){
#rc-home .st-foot{display:grid;grid-template-columns:1fr;gap:12px;text-align:center;justify-items:center}
#rc-home .st-foot>div:first-child{min-height:58px}
#rc-home .st-actions{gap:10px}
}
@media(prefers-reduced-motion:reduce){
#rc-home :is(.st-copy,.st-stage,.st-foot p,.ts-anim,.ind-drawer,.sfl-card,.ind-card){animation:none!important;transition:none!important}
}`}</style>

      {/* ---------- Hero ---------- */}
      <section className="dir-hero">
        <SignalStack />
        <div className="dir-hero-inner">
          <p className="dir-eyebrow dir-fade">Form recovery &amp; revenue tracking</p>
          <h1 className="dir-h1">
            <span className="ln"><span>Recover lost leads.</span></span>
            <span className="ln"><span>See <em>who paid.</em></span></span>
          </h1>
          <p className="dir-sub dir-fade d1">
            Recover contact details from unfinished forms. Follow up with each lead and see which ads brought in paying clients.
          </p>
          <div className="dir-actions dir-fade d2">
            <Link href="/start-trial" className="dir-primary">Start your 7-day free trial</Link>
            <a href="#recovery-proof" className="dir-ghost">Explore Recovery Proof</a>
          </div>
          <div className="dir-legend dir-fade d3">
            <span><i className="kept" /> One script · 60-second setup</span>
            <span><i className="kept" /> Contact fields only, never keystrokes</span>
          </div>
        </div>
      </section>

      <RecoveryShowcase />

      <RecoverySequence />

      {/* ---------- What it does ---------- */}
      <section id="features" className="dir-sec alt fs-sec">
        <div className="dir-wrap">
          <div className="dir-head">
            <p className="dir-eyebrow">Follow-up &amp; ad attribution</p>
            <h2 className="dir-h2">
              Know who to call.<br />
              <em>See which ads worked.</em>
            </h2>
          </div>
          <FeatureStudio />
        </div>
      </section>

      {/* ---------- The ledger ---------- */}
      <section className="dir-sec alt">
        <div className="dir-wrap">
          <div className="bench-pair">
          <div className="dir-head">
            <p className="dir-eyebrow">Form abandonment benchmarks</p>
            <h2 className="dir-h2">
              Nearly half leave<br />
              <em>before they submit.</em>
            </h2>
            <p className="dir-lede">
              Across 93 million sessions in Zuko’s 2025 benchmarks, 48% of people who started a form left it unfinished. On mobile, that rose to 52%.
            </p>
          </div>

          <Benchmark />
          </div>
          <div className="dir-window">
            <div className="dir-window-bar">
              <i /><i /><i />
              <span className="dir-window-label">Sample recovery dashboard</span>
            </div>
            <EveningReplay />
            <LedgerFeed />
          </div>
        </div>
      </section>

      {/* ---------- Prove it on the reader ---------- */}
      <section className="dir-sec lcd">
        <div className="dir-wrap">
          <div className="dir-head center">
            <p className="dir-eyebrow">Interactive demo</p>
            <h2 className="dir-h2">
              Start a form.<br />
              <em>See what gets saved.</em>
            </h2>
            <p className="dir-lede">
              Choose “Use sample” and then “Leave form” to see the record your team would receive.
            </p>
          </div>
          <LiveCaptureDemo />
        </div>
      </section>

      {/* ---------- Setup ---------- */}
      <section className="dir-sec how-it-works-section">
        <div className="dir-wrap">
          <div className="dir-head center">
            <p className="dir-eyebrow">Setup</p>
            <h2 className="dir-h2">From setup to <em>first capture.</em></h2>
            <p className="dir-lede">Three steps. No development team required.</p>
          </div>
          <StepsFlow />
        </div>
      </section>

      <hr className="dir-rule" />

      {/* ---------- Industries ---------- */}
      <section className="dir-sec">
        <div className="dir-wrap">
          <div className="dir-head">
            <p className="dir-eyebrow">Industries</p>
            <h2 className="dir-h2">What’s one more <em>client worth?</em></h2>
            <p className="dir-lede">
              Choose your industry to see what a recovered inquiry could mean for your business.
            </p>
          </div>
          <IndustryDrawers />
        </div>
      </section>

      {/* ---------- Integrations ---------- */}
      <section className="dir-sec alt tight">
        <div className="dir-wrap">
          <div className="dir-head center">
            <p className="dir-eyebrow">Integrations</p>
            <h2 className="dir-h2">Keep the tools <em>you already use.</em></h2>
            <p className="dir-lede">
              Send recovered leads to your CRM, alert your team, and share results with your ad platforms.
            </p>
          </div>
          <IntegrationMarquee />
          <div style={{ textAlign: 'center', marginTop: '2rem' }}>
            <Link href="/integrations" className="dir-ghost">See all integrations</Link>
          </div>
        </div>
      </section>

      <aside aria-label="For agencies" style={{padding:'2rem 1.25rem',textAlign:'center',borderBottom:'1px solid #ffffff18'}}>
        <p className="dir-eyebrow" style={{marginBottom:'.75rem'}}>For agencies</p>
        <p className="dir-lede" style={{margin:'0 auto 1rem',maxWidth:'44ch'}}>Rank clients by payments, spot quiet sites and share reports under your own brand.</p>
        <Link href="/dashboard-tour#agency-tour" className="dir-ghost">Explore the agency console</Link>
      </aside>

      {/* ---------- Proof ---------- */}
      <section className="dir-sec">
        <div className="dir-wrap">
          <div className="dir-head center">
            <p className="dir-eyebrow">Customer stories</p>
            <h2 className="dir-h2">In our <em>customers’ words.</em></h2>
          </div>
          <TestimonialSpotlight />
        </div>
      </section>

      {/* ---------- Pricing ---------- */}
      <section className="dir-sec dir-pricing">
        <div className="dir-wrap">
          <div>
          <p className="dir-eyebrow">Monthly pricing</p>
          <p className="dir-price">$397<small> / month</small></p>
          <p className="dir-price-note">
            One website, every page and form included. 7-day free trial. Cancel anytime.
          </p>
          <div className="dir-actions" style={{ justifyContent: 'center' }}>
            <Link href="/start-trial" className="dir-primary">Start your 7-day free trial</Link>
            <Link href="/pricing" className="dir-ghost">See all plans</Link>
          </div>
          </div>
          <BreakEven />
        </div>
      </section>

      {/* ---------- Concierge ---------- */}
      <section className="dir-sec alt">
        <div className="dir-wrap">
          <div className="dir-concierge-grid">
            <div>
              <p className="dir-eyebrow">Talk to ReCapture</p>
              <a href="tel:+18886060630" className="dir-phone">(888) 606-0630</a>
              <p className="dir-lede">
                Talk to Marissa, our AI concierge. No hold music, no queue, and nobody
                will call you back unless you ask.
              </p>
            </div>
            <ul className="dir-list">
              <li>Ask how ReCapture works with your forms.</li>
              <li>Get a quote for your number of locations.</li>
              <li>Get a personalized page by text before you hang up.</li>
            </ul>
          </div>
        </div>
      </section>

      {/* ---------- Final ---------- */}
      <section className="dir-sec dir-final">
        <Threads />
        <div className="dir-wrap">
          <h2>Recover the inquiry.<br /><em>Track the payment.</em></h2>
          <p>Try ReCapture on your own forms for seven days. Cancel anytime.</p>
          <div className="dir-actions" style={{ justifyContent: 'center' }}>
            <Link href="/start-trial" className="dir-primary">Start your 7-day free trial</Link>
          </div>
          <div className="dir-sublinks">
            <Link href="/demo">Try the live demo</Link>
            <Link href="/pricing">See pricing</Link>
            <Link href="/how-it-works">How it works</Link>
          </div>
        </div>
      </section>

      <Footer />
      </div>{/* /dir-stage */}
    </div>
  )
}
