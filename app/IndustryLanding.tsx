import Link from 'next/link'
import BlogNav from './components/BlogNav'
import FAQSection from './components/FAQSection'
import { IntakeStory, FirmMath, type SectorStory } from './RecoveryShowcase'
import './blog/blog.css'
import './landing.css'

export type Industry = {
  audience:string; headline:string; accent:string; intro:string; result:string
  story:SectorStory; team:string; steps:string[][]; unit:string; plural:string
  profit:number; count:number; closing:string; faq:string[][]; health:boolean
}
export default function IndustryLanding({data:d}:{data:Industry}){
  const needed=Math.ceil(4764/d.profit)
  const faqs=[...d.faq.map(([question,answer])=>({question,answer})),
    {question:'Do I need to rebuild my form?',answer:'Keep your existing form. Install the tracker and test it with fictional contact information before enabling follow-up.'},
    {question:'How should I read the calculator?',answer:'Multiply your estimated profit per additional '+d.unit+' by the number of extra '+d.plural+' you expect in a year. Subtract twelve monthly payments of $397. Actual outcomes depend on your costs and conversion rate.'}]
  return <>
    <BlogNav/>
    <main id="firm" data-figures={String(d.story.amount).length} style={{fontFamily:'var(--font-geist-sans), sans-serif'}}>
      <section className="lfHero lfWrap">
        <div>
          <div className="lfTag">ReCapture for {d.audience}</div>
          <h1>{d.headline}<br/><em>{d.accent}</em></h1>
          <p>{d.intro}</p>
          <div className="lfActions"><Link href="/start-trial">Start your 7-day free trial</Link><a href="#firm-math">Run the numbers</a></div>
          <small>Works with your existing form. <Link href="/demo">Try the live demo →</Link></small>
        </div>
        <div><IntakeStory story={d.story}/><small className="lfNote">Fictional example · {d.result}</small></div>
      </section>
      <section className="lfBand"><div className="lfWrap lfSteps">
        <div className="lfTag">Your team’s next steps</div>
        <h2>{d.team.split('|')[0]} <em>{d.team.split('|')[1]}</em></h2>
        <div className="lfGrid">{d.steps.map(([title,copy],i)=><article key={title}><span>0{i+1} / {['Capture','Follow-up','Recovery Proof'][i]}</span><h3>{title}</h3><p>{copy}</p></article>)}</div>
        {d.health&&<p className="lfSafety">Before launch, review your form fields, contact permissions and data handling with your privacy team. <Link href="/trust">Review trust and privacy →</Link></p>}
      </div></section>
      <section className="lfWrap lfSplit" id="firm-math">
        <div><div className="lfTag">Break-even calculator</div>
        <h2>What would it take <em>to break even?</em></h2>
        <p>At $397 per month, a year costs $4,764. With ${d.profit.toLocaleString('en-US')} in profit per {d.unit}, you’d need {needed} more {needed===1?d.unit:d.plural} a year to cover that cost.</p>
        <p>Try your own numbers. Use profit after direct costs and before the subscription.</p>
        <Link href="/pricing" className="lfLink">Compare plans →</Link></div>
        <FirmMath unit={d.unit} plural={d.plural} initial={d.profit} count={d.count}/>
      </section>
      <section className="lfBand"><div className="lfWrap lfClose"><div className="lfTag">Start with one form</div>
        <h2>{d.closing}</h2><p>Try ReCapture for seven days. Then $397 per month for one website. Cancel anytime.</p>
        <div className="lfActions"><Link href="/start-trial">Start your 7-day free trial</Link><Link href="/form-audit">Get a free form audit</Link></div>
      </div></section>
    </main>
    <FAQSection faqs={faqs}/>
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

#firm[data-figures="7"] .rpDial strong{font-size:clamp(30px,7.5cqw,39px)}
#firm[data-figures="5"] .rpDial strong{font-size:clamp(38px,9.5cqw,49px)}
#firm small a,#firm .lfSafety a{color:var(--ember);text-decoration:none}#firm .lfWrap p.lfSafety{margin:24px 0 0;max-width:86ch;font-size:14px}#firm .lfMath label{line-height:1.3}#firm .rpDial small{text-align:center} @media(max-width:420px){#firm .rpChat div{font-size:13px;padding:12px 14px}#firm .rpMini{font-size:13px}}
`}</style>
  </>
}
