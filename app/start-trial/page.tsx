'use client'

import Link from 'next/link'
import BlogNav from '../components/BlogNav'
import Footer from '../components/Footer'
import '../blog/blog.css'
import '../landing.css'

const plans = [
  { id: 'pro', name: 'Pro', scope: 'One website', price: 397, text: 'Recover unfinished inquiries and see which campaigns brought in paying clients.' },
  { id: 'group', name: 'Group', scope: '2 to 4 locations', price: 897, text: 'Track each location separately and see the combined results in one dashboard.' },
]

export default function StartTrial() {
  return (
    <div className="landing" style={{ background: '#0a0a0b' }}>
      <BlogNav />
      <main className="trialEntry">
        <style>{`
          .trialEntry { max-width: 910px; margin: auto; padding: 120px 20px 72px; text-align: center; color: white; }
          .trialEntry small { color: #ff8951; font-size: 12px; font-weight: 650; text-transform: uppercase; letter-spacing: .14em; }
          .trialEntry h1 { font-size: clamp(36px,5vw,58px); letter-spacing: -.06em; line-height: 1.05; margin: 16px 0; text-wrap: balance; }
          .trialEntry p { color: #bebec6; line-height: 1.55; text-wrap: balance; margin: 0; }
          .trialOptions { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin: 32px auto 24px; }
          .trialOptions article { border: 1px solid #403a37; border-radius: 18px; padding: 30px 24px; background: linear-gradient(155deg,#241c18,#141416 50%); display: flex; flex-direction: column; align-items: center; }
          .trialOptions h2 { font-size: 27px; letter-spacing: -.045em; margin: 6px 0 12px; }
          .trialOptions p { flex: 1; font-size: 15px; }
          .trialOptions strong { font-size: 32px; letter-spacing: -.045em; margin: 22px 0 16px; }
          .trialOptions span { font-size: 14px; letter-spacing: 0; font-weight: 450; color: #c0bfc5; }
          .trialOptions a { width: 100%; color: #160b06; background: linear-gradient(#ff904e,#ff6b30); padding: 15px 8px; border-radius: 9px; font-weight: 700; text-decoration: none; }
          .trialOptions a:hover { filter: brightness(1.08); }
          .trialEntry > a { color: #ff9e6b; padding: 12px 9px; display: inline-block; text-underline-offset: 4px; }
          @media(max-width:680px) {
            .trialEntry { padding: 98px 18px 42px; }
            .trialEntry p { font-size: 15px; }
            .trialOptions { grid-template-columns: 1fr; margin: 22px auto 12px; }
            .trialOptions article { padding: 20px 16px; }
            .trialOptions strong { margin: 12px 0; font-size: 26px; }
            .trialOptions h2 { margin: 5px 0 8px; font-size: 24px; }
          }
        `}</style>
        <small>7-day free trial</small>
        <h1>How many sites will you connect?</h1>
        <p>Card required. No charge today. Cancel before your trial ends to avoid the monthly charge.</p>
        <div className="trialOptions">
          {plans.map(plan => (
            <article key={plan.id}>
              <small>{plan.name}</small>
              <h2>{plan.scope}</h2>
              <p>{plan.text}</p>
              <strong>${plan.price}<span> / month after trial</span></strong>
              <Link href={'/signup?plan=' + plan.id}>Start {plan.name} trial</Link>
            </article>
          ))}
        </div>
        <Link href="/pricing">Compare all plans</Link>
        <Link href="/enterprise">5+ locations</Link>
        <p>Already have an account?</p>
        <Link href="/login">Sign in</Link>
      </main>
      <Footer />
    </div>
  )
}
