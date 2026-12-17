import Link from 'next/link'
import BlogNav from '../components/BlogNav'
import { IntakeStory, FirmMath } from '../RecoveryShowcase'
import Footer from '../components/Footer'
import RelatedPages from '../components/RelatedPages'
import FAQSection from '../components/FAQSection'

import '../blog/blog.css'
import '../landing.css'

export const metadata = {
  title: 'Form Abandonment Recovery for Law Firms | ReCapture',
  description: 'Recover unfinished intake forms, follow up discreetly and track which inquiries become signed clients. Explore a law firm example and model your break-even point.',
  keywords: 'law firm lead recovery, legal intake form abandonment, family law marketing, personal injury lead recovery, law firm intake software',
  alternates: { canonical: '/for-legal' },
  openGraph: {
    title: 'Form Abandonment Recovery for Law Firms | ReCapture',
    description: 'Recover unfinished intake forms, follow up discreetly and track which inquiries become signed clients. Explore a law firm example and model your break-even point.',
    url: 'https://www.userecapture.com/for-legal',
    siteName: 'ReCapture',
    type: 'website',
    images: [{
      url: 'https://www.userecapture.com/api/og?title=Form%20Recovery%20for%20Law%20Firms&eyebrow=For%20Law%20Firms',
      width: 1200,
      height: 630,
      alt: 'ReCapture',
    }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Form Abandonment Recovery for Law Firms | ReCapture',
    description: 'Recover unfinished intake forms, follow up discreetly and track which inquiries become signed clients. Explore a law firm example and model your break-even point.',
    images: ['https://www.userecapture.com/api/og?title=Form%20Recovery%20for%20Law%20Firms&eyebrow=For%20Law%20Firms'],
  },
}


const FAQS = [
  { question:'Will I need a new intake form?', answer:'ReCapture works alongside your existing form. Install the tracker and test your contact fields with a sample inquiry before turning on follow-up.' },
  { question:'What happens when someone leaves at night?', answer:'Your team can review the saved contact details when the office opens. Set quiet hours and check the visitor’s contact preferences before reaching out.' },
  { question:'Does ReCapture send a retainer agreement?', answer:'Your firm handles the consultation and signing. The animation illustrates a possible outcome. Record the result on the original inquiry, then log any payments separately.' },
  { question:'Can my team use Clio Grow or Lawmatics?', answer:'Explore a webhook or Zapier workflow with your CRM administrator. Confirm which fields your setup accepts and test the connection with fictional details.' },
  { question:'How do we measure results?', answer:'Track each stage separately. Count the inquiries your team reached, consultations held and matters signed. Compare the profit from additional matters with your subscription cost.' },
]
export default function ForLegal(){
  return <div style={{background:'#0a0a0b',color:'#fafafa',fontFamily:'var(--font-geist-sans), sans-serif'}}>
    <BlogNav/>
    <main id="firm">
      <section className="lfHero lfWrap">
        <div>
          <div className="lfTag">ReCapture for law firms</div>
          <h1>They left the form.<br/><em>Keep the lead.</em></h1>
          <p>At 9:47 PM, Sarah starts a consultation request and closes the tab. ReCapture saves her contact details so your intake team can follow up in the morning.</p>
          <div className="lfActions"><Link href="/start-trial">Start your 7-day free trial</Link><a href="#firm-math">Run the numbers</a></div>
          <small>Works with your existing intake form.</small>
        </div>
        <div><IntakeStory/><small className="lfNote">Fictional example · $5,000 retainer agreed · Payment pending</small></div>
      </section>
      <section className="lfBand">
        <div className="lfWrap lfSteps">
          <div className="lfTag">Inside your intake team</div>
          <h2>Who needs a call <em>this morning?</em></h2>
          <div className="lfGrid">
            <article><span>01 / Intake</span><h3>Find the unfinished request.</h3><p>Review the contact fields Sarah completed and the ad that brought her to your site. See what’s missing before you reach out.</p></article>
            <article><span>02 / Follow-up</span><h3>Keep the message discreet.</h3><p>Check her contact preferences. Ask if she still wants a consultation and keep sensitive details out of the message.</p></article>
            <article><span>03 / Recovery Proof</span><h3>Connect the retainer to the ad.</h3><p>Record the consultation and signed agreement against the original inquiry. Log the payment when it arrives.</p></article>
          </div>
        </div>
      </section>
      <section className="lfWrap lfSplit" id="firm-math">
        <div><div className="lfTag">Break-even calculator</div>
          <h2>How many new matters <em>cover the cost?</em></h2>
          <p>At $397 per month, a year of ReCapture costs $4,764. Try your average profit per matter after servicing costs, before the subscription.</p>
          <p>Move the sliders to see where you break even. These are sample inputs, not a forecast.</p>
          <Link href="/family-law-roi" className="lfLink">Explore the family law calculator →</Link>
        </div>
        <FirmMath/>
      </section>
      <section className="lfBand"><div className="lfWrap lfClose">
        <div className="lfTag">Your next inquiry</div>
        <h2>See what your intake form <em>misses.</em></h2>
        <p>Try ReCapture for seven days. Then $397 per month for one website. Cancel anytime.</p>
        <div className="lfActions"><Link href="/start-trial">Start your 7-day free trial</Link><Link href="/form-audit">Get a free form audit</Link></div>
        <Link className="lfLink" href="/pricing">Compare plans for multiple offices →</Link>
      </div></section>
    </main>
    <FAQSection faqs={FAQS}/>
    <RelatedPages page="for-legal"/>
    <Footer/>
    <style>{`
#firm{--ember:#ff7645;--line:#343436;color:white;background:radial-gradient(ellipse 46% 29% at 76% 14%,#ff652012,transparent),#0a0a0b}
#firm *{box-sizing:border-box}
#firm .lfWrap{width:min(1180px,calc(100% - clamp(40px,8vw,108px)));margin:auto;padding-block:clamp(64px,7vw,112px)}
#firm .lfHero,#firm .lfSplit{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-items:center;gap:clamp(32px,5vw,86px)}
#firm .lfHero{padding-top:clamp(126px,9vw,156px);padding-bottom:72px}
#firm .lawStory{background:none;padding:0;border:0;overflow:visible}
#firm :is(h1,h2,h3){color:#fff;line-height:1.07;letter-spacing:-.058em;font-weight:640;margin:19px 0 24px;text-wrap:balance}
#firm h1{font-size:clamp(42px,4.55vw,68px)}
#firm h2{font-size:clamp(34px,3.7vw,50px)}
#firm h3{font-size:24px;line-height:1.18;letter-spacing:-.04em}
#firm em,#firm .lfLink{font-style:normal;color:var(--ember)}
#firm .lfTag,#firm article span{color:var(--ember);font-weight:620;font-size:11px;letter-spacing:.15em;text-transform:uppercase}
#firm .lfWrap p:not(.rpSR){font-size:17px;color:#b9b9c0;line-height:1.62;margin:0 0 20px;text-wrap:pretty;max-width:48ch}
#firm .lfHero p:not(.rpSR){font-size:clamp(17px,1.4vw,20px)}
#firm .lfActions{display:flex;flex-wrap:wrap;gap:12px;margin:30px 0 17px}
#firm .lfActions a{padding:16px 21px;border:1px solid var(--line);border-radius:12px;background:#161618;color:white;font-size:15px;line-height:1.3;font-weight:600;text-decoration:none;text-align:center}
#firm .lfActions a:first-child{background:linear-gradient(#ff8c54,#ff6b32);border-color:#ff965c;color:#170e08;box-shadow:0 10px 32px #fa56171e}
#firm .lfActions a:hover{filter:brightness(1.12);transform:translateY(-2px)}
#firm :is(a,input):focus-visible{outline:2px solid var(--ember);outline-offset:4px}
#firm .lfLink{font-size:15px;font-weight:560;text-decoration:none;display:inline-block;padding:10px 0}
#firm .lfLink:hover{text-decoration:underline}
#firm .lfNote,#firm .lfHero>div>small{font-size:13px;line-height:1.55;color:#ababaf}
#firm .lfNote{display:block;margin:16px auto 0;text-align:center}
#firm .lfBand{background:#0e0e10;border-block:1px solid #242426}
#firm .lfGrid{display:grid;grid-template-columns:repeat(3,1fr);margin-top:44px;gap:18px}
#firm article,#firm .lfMath{border-radius:22px;border:1px solid var(--line);background:linear-gradient(145deg,#1b1b1e,#101012 70%);padding:clamp(24px,2.25vw,36px)}
#firm article p:not(.rpSR){font-size:16px;margin:0}
#firm article:hover{border-color:#ff76456b}
#firm-math{scroll-margin-top:68px}
#firm .lfMath{font-variant-numeric:tabular-nums}
#firm .lfMath :is(label,.lfRow,.lfTotal){display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;font-size:16px;color:#cdccd0}
#firm .lfMath :is(b,strong){color:white;font-weight:580}
#firm .lfMath b{font-size:21px}
#firm .lfMath input{width:100%;accent-color:var(--ember);cursor:pointer;height:40px;margin:4px 0 20px}
#firm .lfRow{padding-block:8px}
#firm .lfTotal{margin-top:18px;border-top:1px solid var(--line);padding-top:22px}
#firm .lfTotal strong{font-size:clamp(28px,2.5vw,38px);color:var(--ember);letter-spacing:-.05em}
#firm .lfClose{text-align:center}
#firm .lfClose p{margin-inline:auto!important}
#firm .lfClose .lfActions{justify-content:center}
@keyframes lfRise{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
@media(prefers-reduced-motion:no-preference){
#firm .lfHero>div:first-child,#firm .lfTotal strong{animation:lfRise .46s cubic-bezier(.18,.78,.2,1) both}
#firm .lfTotal strong{animation-duration:.18s}
#firm .lfActions a,#firm article{transition:transform .28s,border-color .28s,filter .28s}
}
@media(max-width:900px){
#firm .lfHero,#firm .lfSplit,#firm .lfGrid{grid-template-columns:minmax(0,1fr)}
#firm .lfWrap{max-width:620px;padding-block:54px}
#firm .lfHero{padding-top:106px;gap:30px;padding-bottom:48px}
#firm .lfGrid{margin-top:28px;gap:12px}
#firm h1{font-size:clamp(32px,10vw,58px);margin:14px 0 18px}
#firm h2{font-size:clamp(30px,8.7vw,42px)}
#firm h3{margin:12px 0}
#firm .lfActions{margin:21px 0 10px}
}
@media(max-width:530px){
#firm .lfActions{display:grid;gap:9px}
#firm .lfActions a{padding:14px 10px}
#firm .lfMath{padding:20px}
#firm .lfMath :is(label,.lfRow,.lfTotal){font-size:14px}
#firm .lfNote{max-width:32ch}
}
`}</style>
  </div>
}
