import Link from 'next/link'
import BlogNav from '../components/BlogNav'
import Footer from '../components/Footer'
import ScrollReveal from '../components/ScrollReveal'
import '../blog/blog.css'
import '../landing.css'

export const metadata = {
  title: 'For Agencies | ReCapture',
  description:
    'Compare payments from recovered inquiries across clients, see who needs follow-up and share branded reports.',
  alternates: { canonical: '/for-agencies' },
}

function AgencyLanding() {
  return (
    <main className="faPage">
      <style>{`
.faPage{font-family:var(--font-geist-sans,Geist),sans-serif;background:#09090b;color:#fafafc;letter-spacing:-.018em;overflow:clip;--ember:#ff824b;--edge:#ffffff20;--gray:#bdbdc6}
.faPage *{box-sizing:border-box}
.faPage :is(h1,h2,h3,p){margin:0;text-wrap:balance}
.faPage :is(h1,h2,h3){color:white;font-weight:650;line-height:1.04;letter-spacing:-.059em}
.faPage h1{font-size:clamp(50px,5.45vw,82px)}
.faPage h2{font-size:clamp(36px,4vw,58px)}
.faPage h3{font-size:22px;letter-spacing:-.035em}
.faPage em{font-style:normal;color:var(--ember)}
.faPage p{color:var(--gray);font-size:clamp(16px,1.3vw,19px);line-height:1.6;margin-top:20px}
.faPage .faK{font-size:11px;letter-spacing:.17em;font-weight:700;text-transform:uppercase;color:var(--ember);margin:0 0 22px}
.faPage section{border-bottom:1px solid var(--edge)}
.faGrid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:clamp(36px,6vw,94px);align-items:center;width:min(1140px,90%);margin:auto;padding:clamp(72px,8vw,122px) 0}
.faHero{background:radial-gradient(ellipse at 78% 45%,#4c241790,transparent 49%),linear-gradient(130deg,#0c0c0d,#09090b)}
.faActions{display:flex;align-items:center;gap:22px;flex-wrap:wrap;margin-top:32px}
.faPage a{font-size:15px;font-weight:600;color:#f2f2f5;text-underline-offset:5px;text-decoration:underline;text-decoration-color:#85858a;display:inline-flex;min-height:46px;align-items:center}
.faPage .faCTA{color:#1d0c04;background:linear-gradient(#ff985e,#ff7036);border-radius:10px;padding:15px 21px;text-decoration:none;box-shadow:inset 0 1px #ffcaa0,0 8px 35px #ee60221c}
.faPage a:focus-visible{outline:2px solid #ff935b;outline-offset:4px}
.faPage a:hover{filter:brightness(1.13)}
.faFrame{border:1px solid #ffffff28;border-radius:23px;box-shadow:0 32px 90px #0006,inset 0 1px #ffffff10;background:linear-gradient(132deg,#292220,#151518 49%,#101013);min-width:0;padding:clamp(20px,2.6vw,36px);font-variant-numeric:tabular-nums;text-align:left}
.faPage .faLine{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:13px 0;border-top:1px solid var(--edge);font-size:15px}
.faLine span{color:#cfcfd6}
.faLine b{white-space:nowrap;letter-spacing:-.025em}
.faPage .faLabel{display:flex;align-items:center;justify-content:space-between;font-size:12px;color:var(--gray);gap:8px}
.faLabel strong{font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:#ffac82}
.faNumber{display:block;font-size:clamp(42px,5vw,68px);letter-spacing:-.065em;line-height:1.1;margin:18px 0 6px}
.faPage .faNote{font-size:13px;line-height:1.55;margin-top:12px;text-wrap:pretty}
.faPlot{display:block;width:100%;margin:12px 0}
.faPlot text{font-size:13px;fill:#dedee4;font-weight:500}
.faPlot rect{transform-box:fill-box;transform-origin:bottom}
.faPlot .fall{transform-origin:top}
.faPage .faSub{font-size:14px;color:#c7c7cf}
.faPage .faSub b{color:#ffad7c}
.faPage .faList{display:grid;gap:25px}
.faList article{display:grid;grid-template-columns:45px 1fr;gap:8px;border-top:1px solid var(--edge);padding-top:23px}
.faList article b{color:var(--ember);letter-spacing:.1em;font-size:13px}
.faList article p{font-size:16px;margin-top:10px;text-wrap:pretty}
.faPage .faPaper{color:#1a1919;background:linear-gradient(120deg,#fffdf7,#ede9e2);transform:rotate(-2deg);box-shadow:0 20px 64px #0009,9px 9px #473e36,10px 10px #716153}
.faPaper .faLine{border-color:#17171723}
.faPaper :is(span,.faNote){color:#191615}
.faPaper .faLabel strong{color:#733114}
.faPaper .faLabel{color:#191615}
.faPaper .faNumber{font-size:clamp(36px,4vw,54px);margin:32px 0 4px}
.faPaper .faSub{display:block;color:#191615;margin-bottom:22px}
.faPaper .faMix{display:flex;gap:3px;height:12px;margin:20px 0;border-radius:3px;overflow:hidden}
.faMix i{transform-origin:left}
.faClosing{text-align:center;padding:clamp(70px,8vw,104px) 6%;background:radial-gradient(ellipse at 50% 110%,#542717,transparent 65%)}
.faClosing p{max-width:600px;margin-inline:auto}
.faClosing .faActions{justify-content:center}
@media(prefers-reduced-motion:no-preference){
.faPage .revealed .faPlot rect{animation:faRise .6s cubic-bezier(.2,.8,.25,1) both}
.faPage .revealed .faMix i{animation:faSweep .5s ease-out both}
@keyframes faRise{from{transform:scaleY(.01)}to{transform:scaleY(1)}}
@keyframes faSweep{from{transform:scaleX(.01)}to{transform:scaleX(1)}}
}
@media(max-width:800px){
.faGrid{grid-template-columns:minmax(0,1fr);max-width:560px;text-align:center;gap:36px;padding:62px 0}
.faPage h1{font-size:clamp(39px,10vw,58px)}
.faPage .faActions{justify-content:center;gap:12px 20px}
.faPage .faLine{font-size:14px}
.faPage .faList article{grid-template-columns:1fr}
.faPage .faPaper{order:2;transform:none}
.faPage .faLabel,.faLabel strong{font-size:10px}
.faPage .faCTA{width:100%;justify-content:center;max-width:400px}
.faPage .faFrame{padding:18px}
}
`}</style>
      <section className="faHero">
        <div className="faGrid">
          <div>
            <p className="faK">ReCapture for agencies</p>
            <h1>
              Which clients <em>got paid?</em>
            </h1>
            <p>
              Connect unfinished forms to follow-ups and logged payments. See what changed across your
              accounts before your next client call.
            </p>
            <div className="faActions">
              <Link className="faCTA" href="/dashboard-tour#agency-tour">
                Tour the agency console
              </Link>
              <Link href="/partners#apply">Become a partner</Link>
            </div>
          </div>
          <div className="faFrame reveal">
            <div className="faLabel">
              <strong>Sample portfolio</strong>5 clients · 30 days
            </div>
            <b className="faNumber">$33,800</b>
            <div className="faSub">
              Logged payments · <b>+$3,655</b> vs. prior period
            </div>
            <svg
              className="faPlot"
              viewBox="0 0 400 156"
              role="img"
              aria-label="Beacon gained $4,590, Cedar gained $865 and Aster declined $1,800. Two clients were unchanged."
            >
              <defs>
                <linearGradient id="faGain" x1="0" x2="0" y1="0" y2="1">
                  <stop stopColor="#ffb27c" />
                  <stop offset="1" stopColor="#f5672b" />
                </linearGradient>
              </defs>
              <path d="M0 125H400M0 75H400M0 25H400" stroke="#ffffff19" strokeDasharray="3 4" />
              <path
                d="M0 125H64M118 42.38H168M222 26.81H272M326 59.21H400"
                fill="none"
                stroke="#ffc09a"
                strokeDasharray="4 3"
              />
              <rect x="64" y="42.38" width="54" height="82.62" rx="4" fill="url(#faGain)" />
              <rect
                style={{ animationDelay: '.24s' }}
                x="168"
                y="26.81"
                width="54"
                height="15.57"
                rx="3"
                fill="url(#faGain)"
              />
              <rect
                className="fall"
                style={{ animationDelay: '.48s' }}
                x="272"
                y="26.81"
                width="54"
                height="32.4"
                rx="4"
                fill="#c18d87"
              />
              <g textAnchor="middle">
                <text x="91" y="148">
                  Beacon
                </text>
                <text x="195" y="148">
                  Cedar
                </text>
                <text x="299" y="148">
                  Aster
                </text>
              </g>
            </svg>
            {[
              ['Beacon Property', '+$4,590'],
              ['Cedar Dental', '+$865'],
              ['Aster Legal', '−$1,800'],
            ].map(([n, v]) => (
              <div className="faLine" key={n}>
                <span>{n}</span>
                <b>{v}</b>
              </div>
            ))}
            <p className="faNote">
              Two clients were unchanged. Payments are grouped by inquiry date and compared with the
              previous 30 days.
            </p>
          </div>
        </div>
      </section>
      <section>
        <div className="faGrid">
          <div>
            <p className="faK">Executive summary</p>
            <h2>
              Start with the clients <em>who need you.</em>
            </h2>
            <p>
              Beacon gained $4,590. Aster dropped $1,800 and has two inquiries waiting for a call. Open the
              oldest inquiry first.
            </p>
            <div className="faActions">
              <Link href="/dashboard-tour#agency-tour">Explore the sample accounts</Link>
            </div>
          </div>
          <div className="faList">
            {[
              [
                'Rank the portfolio',
                'Compare net payments, dollar growth, inquiries and pending follow-ups. Select a client to review the underlying records.',
              ],
              [
                'Check the heartbeat',
                'Choose 24, 48 or 72 hours. The open dashboard flags quiet sites separately from missing keys and failed checks.',
              ],
              [
                'Connect a new client',
                'Invite the account owner to approve access. Share the tracking script, then confirm the first visit on the right domain.',
              ],
            ].map(([title, body], i) => (
              <article key={title}>
                <b>0{i + 1}</b>
                <div>
                  <h3>{title}</h3>
                  <p>{body}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
      <section>
        <div className="faGrid">
          <div className="faFrame faPaper reveal">
            <div className="faLabel">
              <strong>AC Performance Marketing</strong>Sample report
            </div>
            <b className="faNumber">$13,200</b>
            <span className="faSub">Aster Legal · Logged payments</span>
            <div className="faLine">
              <span>Recorded sales</span>
              <b>$15,000</b>
            </div>
            <div className="faLine">
              <span>Awaiting payment</span>
              <b>$1,800</b>
            </div>
            <div className="faMix" aria-hidden="true">
              {[3750, 3750, 3750, 1950].map((v, i) => (
                <i
                  key={i}
                  style={{
                    flex: v,
                    background: ['#a54119', '#df672d', '#f59c65', '#534a44'][i],
                    animationDelay: i * 0.12 + 's',
                  }}
                />
              ))}
            </div>
            {['Google Ads', 'Meta ads', 'Referral', 'Direct'].map((n, i) => (
              <div className="faLine" key={n}>
                <span>{n}</span>
                <b>{i === 3 ? '$1,950' : '$3,750'}</b>
              </div>
            ))}
          </div>
          <div>
            <p className="faK">White-label reporting</p>
            <h2>
              Your name on <em>the numbers.</em>
            </h2>
            <p>
              Show clients which sources led to payments. Keep recorded sales separate so a partial payment
              never looks like a fully paid invoice.
            </p>
            <p>
              Eligible agencies can use their own logo and colors, save a PDF or share a snapshot with a
              separate passcode.
            </p>
          </div>
        </div>
      </section>
      <section className="faClosing">
        <p className="faK">Agency partners</p>
        <h2>
          Bring your first <em>client.</em>
        </h2>
        <p>Tell us how many accounts you manage and where your team needs help with follow-up.</p>
        <div className="faActions">
          <Link className="faCTA" href="/partners#apply">
            Apply to partner
          </Link>
          <Link href="/contact">Talk to ReCapture</Link>
        </div>
      </section>
    </main>
  )
}
export default function ForAgencies() {
  return (
    <>
      <BlogNav />
      <ScrollReveal />
      <AgencyLanding />
      <Footer />
    </>
  )
}
