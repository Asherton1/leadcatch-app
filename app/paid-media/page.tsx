import Link from 'next/link'
import BlogNav from '../components/BlogNav'
import Footer from '../components/Footer'
import MediaPanel from '../components/MediaPanel'
import PhaseFlow from '../components/PhaseFlow'
import AuditPreview from '../components/AuditPreview'
import AuditAct from '../components/AuditAct'
import { SelfAudit, AuditTotal, Verdict } from '../components/SelfAudit'

import FitSlats from '../components/FitSlats'
import './paid-media.css'
import '../landing.css'
import './pm-rebuild.css'

export const metadata = {
  title: 'Paid Media Management: Google, Meta and the rest',
  description:
    'Google Ads, Meta, TikTok, Microsoft and X campaign management for businesses where a single client is worth thousands. A capped client list, weekly account reviews, and the measurement fixed before the bidding.',
  alternates: { canonical: '/paid-media' },
  openGraph: {
    title: 'Paid Media Management: Google, Meta and the rest',
    description:
      'Campaign management for businesses where a single client is worth thousands. Small client list, direct access, and measurement that tells you what a customer actually costs.',
    url: 'https://www.userecapture.com/paid-media',
    siteName: 'ReCapture',
    type: 'website',
    images: [
      {
        url: 'https://www.userecapture.com/api/og?title=Paid+Media+Management&eyebrow=Consulting',
        width: 1200,
        height: 630,
        alt: 'ReCapture',
      },
    ],
  },
}

const FIGURES: [string, string][] = [
  ['~$1M', 'In managed ad spend'],
  ['38', 'Long-term client relationships'],
  ['10+', 'Years buying media'],
  ['Weekly', 'Account reviews'],
]

const NOT = [
  'SEO',
  'Social media management',
  'Content calendars',
  'Branding',
  'Email marketing',
]

/* The service standards. Every one of these is a claim the page already made
   further down in prose, moved to where somebody deciding whether we are
   serious will actually see it. */
const STANDARDS: [string, string][] = [
  ['In the account', 'We check bids, creative and spend several times a week.'],
  [
    'Written report',
    'Every month you see spend, results and the changes we made.',
  ],
  ['Between reports', 'We flag meaningful changes as soon as we see them.'],
  ['When you email', 'You reach the person managing your account.'],
]

function Section({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <section className="pm2-section">
      <div className="pm2-wrap pm2-grid">
        <p className="pm2-label">{label}</p>
        <div className="pm2-col">{children}</div>
      </div>
    </section>
  )
}

function ChannelStudy() {
  const channels = [
    ['Search', 11, 24],
    ['Social', 4, 19],
    ['Display', 0, 2],
    ['Retargeting', 3, 9],
  ] as const
  return (
    <div
      className="cost-study"
      role="group"
      aria-label="Sample account comparison"
    >
      <div className="cost-cap">
        <span>Sample account</span>
        <span>$13,690 spent</span>
      </div>
      <input
        id="as-sent"
        type="radio"
        name="reporting"
        aria-label="As reported"
      />
      <input
        id="checked"
        type="radio"
        name="reporting"
        aria-label="After audit"
        defaultChecked
      />
      <div className="cost-total">
        <div>
          <strong>
            <span className="cost-was">18</span>
            <span className="cost-now">54</span>
          </strong>
          Recorded conversions
        </div>
        <div>
          <strong>
            <span className="cost-was">$761</span>
            <span className="cost-now">$254</span>
          </strong>
          Cost per conversion
        </div>
      </div>
      <div className="cost-field">
        {channels.map(([name, before, after], i) => (
          <div
            key={name}
            className="cost-lane"
            style={
              {
                '--pre': before / 24,
                '--post': after / 24,
                '--d': i * 0.11 + 's',
              } as React.CSSProperties
            }
          >
            <div className="cost-base">
              <div className="cost-pillar">
                <b>
                  <span className="cost-was">{before}</span>
                  <span className="cost-now">{after}</span>
                </b>
                <i />
                <em />
              </div>
            </div>
            <span>{name}</span>
          </div>
        ))}
      </div>
      <div className="cost-tabs">
        <label htmlFor="as-sent">As reported</label>
        <label htmlFor="checked">After audit</label>
      </div>
    </div>
  )
}

export default function PaidMediaPage() {
  return (
    <SelfAudit>
      <div className="pm-page pm2 pmc">
        <style>{`.pmc.pm2{background:#09090a}
.pmc .pm2-hero{display:block;min-height:0;padding:clamp(155px,13vw,192px) 0 105px;overflow:hidden;background:radial-gradient(ellipse at 80% 53%,#441c0c88,transparent 51%),linear-gradient(150deg,#121214,#09090a 56%)}
.pmc .pm2-hero .pm2-wrap{display:grid;grid-template-columns:1fr 1fr;gap:5%;align-items:center}
.pmc .pm2-headline{font-size:clamp(46px,5.38vw,76px);line-height:1.015;letter-spacing:-.065em;font-weight:640;text-wrap:initial;margin-bottom:24px}
.pmc .pm2-muted{color:#a2a2a9}
.pmc .pm2-sub{font-size:clamp(16px,1.38vw,19px);max-width:43ch;line-height:1.58;color:#c1c2c8;letter-spacing:-.016em}
.pmc .pm2-eyebrow,.pmc .pm2-label,.pmc .pm2-band-label{color:#ff915a;font-size:11px;letter-spacing:.16em}
.pmc .cost-links{display:flex;align-items:center;gap:24px;flex-wrap:wrap;margin-top:32px}
.pmc .pm2-cta-btn{background:#ff7137;color:#100e0b;text-decoration:none;font-weight:640;font-size:15px;border-radius:13px;display:inline-flex;align-items:center;gap:12px;justify-content:center;padding:16px 23px;line-height:1.3;box-shadow:0 6px 27px #ff66232a;transition:background .26s}
.pmc .pm2-cta-btn:hover{background:#ff955b;color:#100e0b;gap:12px}
.cost-next{font-size:14px;color:#e9e9ed;text-decoration:none}
.cost-next:hover{color:#ff915a}
.cost-study{isolation:isolate;position:relative;border-radius:32px;background:linear-gradient(132deg,#322824aa,#161517 40%,#101012 76%,#201912) padding-box,linear-gradient(130deg,#ffc6a47a,#49403d 28%,#29282a 56%,#ff96546e) border-box;border:1px solid transparent;box-shadow:inset 0 2px 1px #ffffff12,0 38px 70px #0009,0 7px 0 -2px #201b19,0 8px 0 -2px #70412f;padding:clamp(24px,2.55vw,38px);min-width:0;container-type:inline-size}
.cost-cap,.cost-total,.cost-tabs{display:flex;align-items:center;justify-content:space-between}
.cost-cap{color:#dbd6d2;font-size:14px;letter-spacing:-.012em;font-weight:490}
.cost-cap span:first-child{display:flex;align-items:center;gap:9px}
.cost-cap span:first-child:before{content:'';height:7px;width:7px;background:#ff8646;box-shadow:0 0 12px #ff702d;border-radius:50%}
.cost-total{margin-block:23px 0;border-top:1px solid #ffffff16;padding-top:21px;gap:4px;color:#bdb9b8;font-size:clamp(11px,3.2cqw,14px);letter-spacing:-.01em}
.cost-total strong{color:white;display:block;line-height:1.1;letter-spacing:-.06em;font-weight:610;font-size:clamp(34px,11.5cqw,55px);margin-bottom:4px}
.cost-total div:last-child{text-align:right}
.cost-total div:last-child strong{color:#ff8548}
.cost-study input{position:absolute;width:1px;height:1px;clip-path:inset(50%);bottom:38px}
.cost-study .cost-now,.cost-study #checked:checked~* .cost-was{display:none}
.cost-study #checked:checked~* .cost-now,.cost-study #as-sent:checked~* .cost-was{display:inline-block;animation:cost-swap .56s ease-out}
.cost-field{display:grid;grid-template-columns:repeat(4,1fr);margin:60px 0 26px;position:relative}
.cost-field:before{content:'';position:absolute;inset:0 0 36px;background:linear-gradient(#fff1 1px,transparent 1px) 0 0/100% 25%;mask-image:linear-gradient(to right,transparent,#000 15% 85%,transparent)}
.cost-lane{text-align:center;min-width:0;color:#c7c5c7;font-size:clamp(10px,3.03cqw,14px);letter-spacing:-.015em}
.cost-base{position:relative;height:clamp(92px,32cqw,158px);margin:0 auto 20px;width:60%;border-radius:50% / 8%}
.cost-base:before{position:absolute;content:'';inset:auto -12% -10px;height:20px;border:1px solid #ffa96742;box-shadow:0 0 26px #ff5d2133;border-radius:50%;background:radial-gradient(#ff934e55,#ff621810 65%,transparent)}
.cost-pillar{position:absolute;inset:auto 0 0;--v:var(--pre);height:calc(var(--v) * 100%);transition:height .9s var(--d) cubic-bezier(.22,.8,.22,1);animation:cost-rise 1.15s var(--d) cubic-bezier(.18,.85,.26,1) backwards}
#checked:checked~.cost-field .cost-pillar{--v:var(--post)}
.cost-pillar b{position:absolute;bottom:calc(100% + 12px);width:100%;left:0;font-weight:580;font-size:clamp(14px,4.5cqw,19px);line-height:1;color:#fff}
.cost-pillar i,.cost-pillar em{position:absolute;display:block;left:0;width:100%}
.cost-pillar i{inset:0;overflow:hidden;border-radius:0 0 50% 50% / 0 0 8px 8px;box-shadow:inset 0 -2px 3px #ffc092,inset 0 -10px 16px #ff64058a,0 0 27px #ff591838;background:linear-gradient(90deg,#ffa365,#c64019 6%,#ffac566b 15%,#ff48048a 33%,#ff752ca8 63%,#ffcd8790 85%,#b6370f 94%,#ffb773),repeating-linear-gradient(0deg,#ffab613b 0 1px,transparent 1px 8px),linear-gradient(#ff7333,#481304 85%)}
.cost-pillar i:after{content:'';position:absolute;inset:0;background:linear-gradient(transparent 26%,#ffd8a335 45%,#ffd9acb0 50%,transparent 53%);animation:cost-sheen 4.6s calc(var(--d) * 3) infinite ease-in-out}
.cost-pillar em{top:-6px;border-radius:50%;height:13px;background:radial-gradient(ellipse,#ff883a,#ffac65 70%);border:1px solid #ffda9a;box-shadow:inset 0 -2px 3px #ff590e,0 0 12px #ff802991}
#as-sent:checked~.cost-field .cost-lane:nth-child(3) :is(em,i){opacity:0}
.cost-tabs{border-radius:100px;background:#080809;border:1px solid #ffffff20;padding:4px;position:relative}
.cost-tabs:before{content:'';position:absolute;inset:4px auto 4px 4px;width:calc(50% - 4px);border-radius:100px;background:linear-gradient(#3b3837,#2b2826);box-shadow:inset 0 1px #ffffff24;transition:transform .4s cubic-bezier(.25,.9,.25,1)}
#checked:checked~.cost-tabs:before{transform:translateX(100%)}
.cost-tabs label{position:relative;font-size:14px;cursor:pointer;text-align:center;width:50%;padding:11px 0;line-height:1.4;color:#a7a6ac;font-weight:520;border-radius:100px}
#checked:checked~.cost-tabs label:last-child,#as-sent:checked~.cost-tabs label:first-child{color:#fff}
#checked:focus-visible~.cost-tabs label:last-child,#as-sent:focus-visible~.cost-tabs label:first-child{outline:2px solid #ff8747}
@keyframes cost-swap{from{opacity:.25;transform:translateY(5px)}}
@keyframes cost-rise{from{height:0}}
@keyframes cost-sheen{0%,32%{transform:translateY(110%)}75%,100%{transform:translateY(-110%)}}
.pmc .aa{border-top:1px solid #ffffff14;background:radial-gradient(ellipse at 18% 50%,#22150f,transparent 43%),#09090a}
.pmc .aa-wrap{max-width:1160px;gap:6%}
.pmc .aa-num,.pmc .aa-cur{color:#ff884c;font-weight:590}
.pmc .aa-fig:last-child .aa-num{color:white}
.pmc .aa-meter-track i{background:linear-gradient(90deg,#ff5e1a,#ffbb7d);box-shadow:0 0 14px #ff712877}
.pmc .aa-finds{gap:clamp(55px,10vh,112px);padding-block:18vh}
.pmc .aa-find{padding:32px;gap:12px;grid-template-columns:36px minmax(0,1fr);border-radius:24px;border:1px solid #ffffff12;background:linear-gradient(130deg,#211c19,#101012 67%);transition:opacity .55s,transform .65s,border-color .65s}
.pmc .aa-find.is-on{border-color:#ff94553d}
.pmc .aa-find-title{font-weight:580;letter-spacing:-.035em}
.pmc .aa-find-text,.pmc .pm2-prose p,.pmc .pm2-band-note,.pmc .pm2-caption,.pmc .pm2-cta-sub{color:#bdbdc3;line-height:1.63}
.pmc .aa-find-effect{font-family:inherit;letter-spacing:-.012em;font-size:15px;color:#ff985f}
.pmc .aa-close-text{padding:0;font-weight:500;letter-spacing:-.02em}
.pmc .pm2-record{background:#131315;padding:60px 0;border-block:1px solid #ffffff12}
.pmc .pm2-figure-num{font-size:clamp(32px,4vw,55px);letter-spacing:-.05em;font-weight:610;color:#ff854c}
.pmc .pm2-figure-label{color:#c0bfc5}
.pmc .pm2-section{padding-block:clamp(68px,8vw,110px)}
.pmc .pm2-section:nth-of-type(even){background:#0f0f11}
.pmc .pm2-grid{grid-template-columns:1fr;gap:22px}
.pmc .pm2-label{position:static;padding:0}
.pmc .pm2-label:before,.pmc .pm2-band-label:before{display:none}
.pmc .pm2-col{display:grid;grid-template-columns:minmax(0,.85fr) minmax(0,1.15fr);align-items:start;column-gap:7%;grid-template-rows:auto 1fr}
.pmc .pm2-col>*{grid-column:1}
.pmc .pm2-col :is(.pm2-exhibit,.fit,.pm2-stack,.pm2-standards){grid-column:2;grid-row:1/4;margin:0;align-self:center}
.pmc .pm2-col .pm2-caption{grid-column:2;grid-row:4;font-size:14px;max-width:60ch;margin:18px 0 0}
.pmc .pm2-col .pm2-cadence,.pmc .pm2-col .sa-verdict{grid-column:1/-1;margin-top:48px}
.pmc .pm2-col .pm2-cadence{grid-template-columns:.85fr 1.15fr;gap:7%}
.pmc .pm2-col .pm2-cadence .pm2-month{margin:0}
.pmc .pm2-h2,.pmc .pm2-band-h,.pmc .pm2-cta-h,.pmc .pm2-say{font-size:clamp(36px,4vw,56px);letter-spacing:-.055em;font-weight:610;line-height:1.055;text-wrap:balance}
.pmc .pm2-stack{border:1px solid #ffffff18;border-radius:22px;padding:32px;gap:20px;background:radial-gradient(ellipse at bottom right,#391d10,transparent 66%),#171719;grid-template-columns:1fr;align-items:start}
.pmc .pm2-stack-label{font-size:11px;color:#ee955e}
.pmc .pm2-stack-names{font-size:clamp(30px,3.3vw,46px);font-weight:580;letter-spacing:-.05em}
.pmc .pm2-stack-rest{border-top:1px solid #ffffff1c;padding-top:22px}
.pmc .pm2-stack-minor{font-size:18px;color:#dadade}
.pmc .fit-row{transition:background .35s}
.pmc .fit-row.is-open{background:linear-gradient(90deg,#ff76200e,transparent)}
.pmc .fit-name{letter-spacing:-.028em;font-weight:550}
.pmc .pm2-exhibit :is(.mp,.ap,.pf){margin:0 auto;max-width:100%}
.pmc :is(.mp,.ap-panel,.pf-phase,.sa-verdict){border-color:#ffffff1f;border-radius:20px;background:linear-gradient(140deg,#1e1d1e,#111113);box-shadow:0 23px 50px #0004}
.pmc .pm2-standard-k{font-family:inherit;text-transform:none;letter-spacing:-.022em;font-size:18px;font-weight:580;color:#ff915c}
.pmc .pm2-month-run{position:relative;overflow:hidden}
.pmc .pm2-month-run:after{content:'';position:absolute;inset:0;background:linear-gradient(90deg,transparent,#ff8a3538,transparent);animation:cost-week 5s linear infinite}
@keyframes cost-week{from{transform:translateX(-100%)}to{transform:translateX(100%)}}
.pmc .pm2-band{padding-block:74px}
.pmc .pm2-band-label{padding:0}
.pmc .pm2-band-note{max-width:64ch;margin-top:18px}
.pmc .pm2-band-say{background:linear-gradient(120deg,#21130c,#101012 69%)}
.pmc .pm2-say{max-width:28ch}
.pmc .pm2-cta{text-align:center;padding-block:clamp(85px,10vw,144px);background:radial-gradient(ellipse at bottom,#4b2210,transparent 65%)}
.pmc .pm2-cta-h{max-width:19ch;margin:0 auto 22px;font-size:clamp(40px,5.3vw,75px)}
.pmc .pm2-cta-sub{max-width:50ch;margin:0 auto 30px}
@supports(animation-timeline:view()){
 @media(prefers-reduced-motion:no-preference){
 .pmc :is(.pm2-h2,.pm2-stack,.pm2-standard,.pm2-figure,.pm2-band-h,.pm2-say,.pm2-cta-h){animation:cost-enter linear both;animation-timeline:view();animation-range:entry 0% entry 90%}
 @keyframes cost-enter{from{opacity:.72;transform:translateY(18px)}to{opacity:1;transform:none}}
 }}
@media(max-width:1080px){.pmc .cost-links{gap:16px}.pmc .pm2-cta-btn{padding:15px 16px}.pmc .pm2-col{column-gap:4%}.pmc .pm2-h2{font-size:38px}}
@media(max-width:900px){
.pmc .pm2-hero{padding:39px 0 65px}
.pmc .pm2-wrap{padding:0 5.2vw}
.pmc .pm2-hero .pm2-wrap{grid-template-columns:1fr;gap:34px;max-width:660px}
.pmc .cost-copy{text-align:center}
.pmc .pm2-headline{font-size:clamp(40px,9.8vw,62px);margin:0 auto 18px}
.pmc .pm2-sub{margin:auto}
.pmc .pm2-eyebrow{margin-bottom:14px}
.pmc .cost-links{margin-top:23px;justify-content:center}
.pmc .cost-links .pm2-cta-btn{width:auto;font-size:14px}
.pmc .cost-study{width:100%;padding:21px;border-radius:24px}
.pmc .cost-cap{font-size:13px}
.pmc .cost-total{margin-top:15px;padding-top:15px}
.pmc .cost-field{margin:46px 0 17px}
.pmc .cost-tabs label{font-size:13px}
.pmc .aa-wrap{gap:0}
.pmc .aa-stage{top:66px}
.pmc .aa-finds{padding-block:9vh;gap:50px}
.pmc .aa-find{display:block;padding:22px}
.pmc .aa-find-n{display:block;margin-bottom:12px;padding:0}
.pmc .pm2-figures{grid-template-columns:repeat(2,minmax(0,1fr));gap:25px 15px}
.pmc .pm2-col,.pmc .pm2-col .pm2-cadence{display:flex;flex-direction:column;gap:0}
.pmc .pm2-col>*{width:100%;min-width:0}
.pmc .pm2-col :is(.pm2-exhibit,.fit,.pm2-stack,.pm2-standards){margin:18px 0}
.pmc .pm2-col .pm2-cadence,.pmc .pm2-col .sa-verdict,.pmc .pm2-col .pm2-cadence .pm2-month{margin-top:26px}
.pmc .pm2-prose p{font-size:16px}
.pmc .pm2-stack{padding:24px}
.pmc .pm2-h2{font-size:clamp(32px,8.7vw,46px);margin-bottom:17px}
.pmc .pm2-label{margin:0}
.pmc .pm2-record{padding:40px 0}
.pmc .pm2-cta-btn{max-width:400px}
}
@media(max-width:420px){.pmc .cost-next{font-size:13px}.pmc .cost-links{gap:12px}.pmc .cost-links .pm2-cta-btn{padding:14px}.pmc .cost-study{padding:17px}.pmc .cost-cap{font-size:12px}.pmc .cost-lane{font-size:10px}}
@media(prefers-reduced-motion:reduce){.pmc .cost-study *,.pmc .cost-study :before,.pmc .cost-study :after,.pmc .pm2-month-run:after{animation:none!important;transition:none!important}}
@media(max-width:600px){.pmc .pm2-hero{padding-top:28px}.pmc .pm2-headline{line-height:1.03;margin-bottom:13px}.pmc .pm2-sub{font-size:15px;line-height:1.46}.pmc .cost-links{margin-top:18px}.pmc .pm2-hero .pm2-wrap{gap:24px}.pmc .cost-total{padding-top:12px;margin-top:12px}.pmc .cost-field{margin:41px 0 12px}.pmc .cost-base{height:86px}.pmc .cost-tabs label{padding:10px 0}}
.pmc .pm2-grid{grid-template-columns:minmax(0,1fr)}
.pmc .pm2-col{min-width:0}
@media(max-width:490px){
.pmc .mp-summary{padding:16px 12px;display:grid;grid-template-columns:1fr 1.08fr 1fr;gap:7px;align-items:start}
.pmc .mp-divider{display:none}
.pmc .mp-head{padding:14px 12px;gap:6px}
.pmc .mp-stat-label,.pmc .mp-state,.pmc .mp-title{font-size:9px;letter-spacing:.025em}
.pmc .mp-stat-num{font-size:16px}
.pmc .mp-row{grid-template-columns:78px 53px minmax(0,1fr) 20px;gap:6px}
.pmc .mp-platforms,.pmc .mp-rows{padding-inline:12px}
}
`}</style>
        <BlogNav />
        <AuditTotal n={6} />

        <section className="pm2-hero">
          <div className="pm2-wrap">
            <div className="cost-copy">
              <p className="pm2-eyebrow">Paid media consulting</p>
              <h1 className="pm2-headline">
                Which ads
                <br />
                actually bring
                <br />
                <span className="pm2-muted">you clients?</span>
              </h1>
              <p className="pm2-sub">
                We manage Google and Meta ads for high-ticket businesses. Work
                directly with your media buyer and see where your budget goes
                every month.
              </p>
              <div className="cost-links">
                <Link href="/audit" className="pm2-cta-btn">
                  Get a free audit <span aria-hidden="true">→</span>
                </Link>
                <a className="cost-next" href="#findings">
                  See the findings ↓
                </a>
              </div>
            </div>
            <ChannelStudy />
          </div>
        </section>
        <div id="findings" style={{ scrollMarginTop: '68px' }} />
        <AuditAct />

        <section className="pm2-record">
          <div className="pm2-wrap">
            <dl className="pm2-figures">
              {FIGURES.map(([num, label]) => (
                <div className="pm2-figure" key={label}>
                  <dt className="pm2-figure-num">{num}</dt>
                  <dd className="pm2-figure-label">{label}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <Section label="The problem">
          <h2 className="pm2-h2">Same spend. A different picture.</h2>
          <div className="pm2-prose">
            <p>
              The sample account spent $13,690. Its report counted some visitors
              twice and missed phone calls and unfinished inquiries. Correcting
              those errors changes which campaigns look worth funding.
            </p>
            <p>
              A recorded conversion can be a call, an inquiry or a form
              submission. To measure the cost of a signed client, we match those
              actions to sales outcomes.
            </p>
          </div>
          <div className="pm2-exhibit">
            <MediaPanel />
          </div>
          <p className="pm2-caption">
            Illustrative account. The audit changes what gets counted for the
            same month of advertising.
          </p>
        </Section>

        <Section label="The work">
          <h2 className="pm2-h2">Where we put your budget.</h2>

          <div className="pm2-stack">
            <div className="pm2-stack-main">
              <p className="pm2-stack-label">Core platforms</p>
              <p className="pm2-stack-names">
                Google Ads<span>Meta</span>
              </p>
            </div>
            <div className="pm2-stack-rest">
              <p className="pm2-stack-label">When the audience fits</p>
              <p className="pm2-stack-minor">TikTok, Microsoft, X</p>
            </div>
          </div>

          <div className="pm2-prose">
            <p>
              We start with the decisions your customers make. What do they
              search for? Where do they first see you? Which inquiries become
              appointments and signed clients?
            </p>
            <p>
              We check conversion tracking, assign values to the actions that
              matter, then rebuild campaigns around what actually produces
              revenue. A cheap lead can turn out to be your most expensive
              client.
            </p>
          </div>
        </Section>

        <Section label="The fit">
          <h2 className="pm2-h2">
            When a new client is worth four or five figures.
          </h2>
          <FitSlats />
          <div className="pm2-prose">
            <p>
              Four qualified inquiries can beat forty that never turn into
              business. Choose your industry to see how that changes the way we
              buy media.
            </p>
          </div>
        </Section>

        <Section label="The audit">
          <h2 className="pm2-h2">What’s in your free audit?</h2>
          <div className="pm2-prose">
            <p>
              Send account exports for a period you’re comfortable sharing.
              We’ll show you where the budget went, which numbers to trust and
              what we’d change first. If everything looks good, we’ll tell you
              that too.
            </p>
            <Link href="/audit" className="pm2-cta-btn">
              Request an audit <span aria-hidden="true">→</span>
            </Link>
          </div>
          <div className="pm2-exhibit">
            <AuditPreview />
          </div>
          <Verdict />
        </Section>

        <Section label="The cadence">
          <h2 className="pm2-h2">What happens each week.</h2>

          <ul className="pm2-standards">
            {STANDARDS.map(([k, v]) => (
              <li className="pm2-standard" key={k}>
                <span className="pm2-standard-k">{k}</span>
                <span className="pm2-standard-v">{v}</span>
              </li>
            ))}
          </ul>

          <div className="pm2-cadence">
            <div className="pm2-prose">
              <p>
                We review search terms, bids and creative fatigue throughout the
                month. When a campaign stops earning its budget, we move spend
                to opportunities that look stronger. Here’s a sample month.
              </p>
            </div>

            <figure className="pm2-month">
              <figcaption className="pm2-month-cap">A month</figcaption>
              <div className="pm2-month-run">
                <span className="pm2-month-run-label">
                  Account worked, several times a week
                </span>
              </div>
              <ol className="pm2-month-marks">
                <li>
                  <b>Wk 1</b>
                  <span>Search terms, bids</span>
                </li>
                <li>
                  <b>Wk 2</b>
                  <span>Creative fatigue</span>
                </li>
                <li>
                  <b>Wk 3</b>
                  <span>Budget reallocation</span>
                </li>
                <li className="is-report">
                  <b>Wk 4</b>
                  <span>Written report</span>
                </li>
              </ol>
              <p className="pm2-month-note">
                Anything meaningful in between reaches you then, not four weeks
                later.
              </p>
            </figure>
          </div>
        </Section>

        <section className="pm2-band">
          <div className="pm2-wrap">
            <p className="pm2-band-label">The limits</p>
            <h2 className="pm2-band-h">What we do not do.</h2>
            <ul className="pm2-nots">
              {NOT.map((v) => (
                <li key={v}>
                  <span className="pm2-nots-x" aria-hidden="true" />
                  {v}
                </li>
              ))}
            </ul>
            <p className="pm2-band-note">
              We focus on paid acquisition. If you need help in one of these
              areas, we can point you to a specialist.
            </p>
          </div>
        </section>

        <section className="pm2-band pm2-band-say">
          <div className="pm2-wrap">
            <p className="pm2-band-label">How we protect the work</p>
            <blockquote className="pm2-say">
              We keep the client list small so the person you hire stays in your
              account.
            </blockquote>
            <p className="pm2-band-note">
              When we’re at capacity, we’ll tell you up front.
            </p>
          </div>
        </section>

        <Section label="The software">
          <h2 className="pm2-h2">Why we built ReCapture.</h2>
          <div className="pm2-prose">
            <p>
              After a decade of buying ads, I kept seeing the same gap. People
              started forms, entered contact details and left. The platforms
              learned from the people who finished. The rest of that demand
              disappeared.
            </p>
            <p>
              We fix the measurement first. Then, if unfinished forms are
              costing you business, ReCapture can help you follow up and feed
              those signals back into your campaigns.
            </p>
          </div>
          <div className="pm2-exhibit">
            <PhaseFlow />
          </div>
          <p className="pm2-caption">
            Consulting stands on its own. ReCapture is optional.
          </p>
        </Section>

        <section className="pm2-cta">
          <div className="pm2-wrap">
            <h2 className="pm2-cta-h">
              Put your ad spend under the microscope.
            </h2>
            <p className="pm2-cta-sub">
              Send exports for whatever period you are comfortable sharing. You
              will get the teardown and the strategy back, at no cost and with
              nothing attached.
            </p>
            <Link href="/audit" className="pm2-cta-btn">
              Request the audit <span aria-hidden="true">&rarr;</span>
            </Link>

            <p className="pm2-cta-more">
              Explore our work on{' '}
              <Link href="/blog/topic/paid-media">paid media</Link>
            </p>
          </div>
        </section>

        <Footer />
      </div>
    </SelfAudit>
  )
}
