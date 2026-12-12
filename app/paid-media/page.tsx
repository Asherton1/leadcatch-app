import Link from 'next/link'
import BlogNav from '../components/BlogNav'
import Footer from '../components/Footer'
import MediaPanel from '../components/MediaPanel'
import PhaseFlow from '../components/PhaseFlow'
import AuditPreview from '../components/AuditPreview'
import AuditAct from '../components/AuditAct'
import { SelfAudit, AuditTotal, Verdict } from '../components/SelfAudit'
import SignalField from '../components/SignalField'
import FitSlats from '../components/FitSlats'
import './paid-media.css'
import '../landing.css'
import './pm-rebuild.css'

export const metadata = {
  title: 'Paid Media Management: Google, Meta and the rest',
  description: 'Google Ads, Meta, TikTok, Microsoft and X campaign management for businesses where a single client is worth thousands. A capped client list, weekly account reviews, and the measurement fixed before the bidding.',
  alternates: { canonical: '/paid-media' },
  openGraph: {
    title: 'Paid Media Management: Google, Meta and the rest',
    description: 'Campaign management for businesses where a single client is worth thousands. Small client list, direct access, and measurement that tells you what a customer actually costs.',
    url: 'https://www.userecapture.com/paid-media',
    siteName: 'ReCapture',
    type: 'website',
    images: [{
      url: 'https://www.userecapture.com/api/og?title=Paid+Media+Management&eyebrow=Consulting',
      width: 1200, height: 630, alt: 'ReCapture',
    }],
  },
}

const FIGURES: [string, string][] = [
  ['~$1M', 'In managed ad spend'],
  ['38', 'Long-term client relationships'],
  ['10+', 'Years buying media'],
  ['Weekly', 'Account reviews, not monthly check-ins'],
]

const NOT = ['SEO', 'Social media management', 'Content calendars', 'Branding', 'Email marketing']

/* The service standards. Every one of these is a claim the page already made
   further down in prose, moved to where somebody deciding whether we are
   serious will actually see it. */
const STANDARDS: [string, string][] = [
  ['In the account', 'Several times a week. Not once a month before the report.'],
  ['Written report', 'Every month: what was spent, what it produced, what changed.'],
  ['Between reports', 'Anything meaningful reaches you when it happens, not four weeks later.'],
  ['When you email', 'You get the person making the changes. No ticket queue, no coordinator.'],
]

function Section({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <section className="pm2-section">
      <div className="pm2-wrap pm2-grid">
        <p className="pm2-label">{label}</p>
        <div className="pm2-col">{children}</div>
      </div>
    </section>
  )
}

export default function PaidMediaPage() {
  return (
    <SelfAudit>
    <div className="pm-page pm2">
      <BlogNav />
      <AuditTotal n={6} />

      <section className="pm2-hero pm2-stage">
        <SignalField />
        <div className="pm2-wrap">
          <p className="pm2-eyebrow">Consulting</p>
          <h1 className="pm2-headline">
            Somebody has to actually <span className="pm2-muted">be in the account.</span>
          </h1>
          <p className="pm2-sub">
            We run Google and Meta for businesses where a single client is worth
            thousands. Senior hands on the account from the first day, a written
            report every month, and the person making the changes is the person
            you email.
          </p>
          {/* The hero had no action at all, and the page's only button sat at
              92% scroll depth. On a phone that is sixteen screens before a
              visitor is offered anything to do. */}
          <p className="pm2-hero-cta">
            <Link href="/audit" className="pm2-cta-btn">
              Request the audit <span aria-hidden="true">&rarr;</span>
            </Link>
          </p>
        </div>
        <span className="sf-cue">
          <span className="sf-cue-line" />
          Same account, measured properly
        </span>
      </section>

      {/* The argument used to be made three times over: a pair of figures
          correcting themselves on a timer, a bar counting findings, and two
          paragraphs saying it again. One act now, and it is the main event. */}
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
        <h2 className="pm2-h2">It usually starts with a number that is wrong.</h2>
        <div className="pm2-prose">
          <p>
            Almost every account we open has the same problem, and it is never the
            creative. The dashboard says{' '}
            performance is unmeasured, because the tracking is incomplete and the
            reporting is confident about it.
          </p>
          <p>
            Spend is going out. The number that should tell you whether any of it
            worked is{' '}
            a count of button clicks, and nobody has checked it since the day it
            was installed.
          </p>
        </div>

        <div className="pm2-exhibit"><MediaPanel /></div>
        <p className="pm2-caption">
          Same spend, same campaigns, same month. The only thing that changed was
          that the measurement started working.
        </p>
      </Section>

      <Section label="The work">
        <h2 className="pm2-h2">What we actually do.</h2>

        {/* The sentence said "most accounts need two run properly" and
            then listed five platforms in a row, which argues the
            opposite. Set as two groups at two sizes, the shape of the
            list makes the point before the sentence does. */}
        <div className="pm2-stack">
          <div className="pm2-stack-main">
            <p className="pm2-stack-label">Run properly</p>
            <p className="pm2-stack-names">Google Ads<span>Meta</span></p>
          </div>
          <div className="pm2-stack-rest">
            <p className="pm2-stack-label">Where they fit</p>
            <p className="pm2-stack-minor">TikTok, Microsoft, X</p>
          </div>
        </div>

        <div className="pm2-prose">
          <p>
            Most accounts do not need five platforms. Most accounts need two run
            properly.
          </p>
          <p>
            Before anything gets restructured, the measurement gets fixed. Conversion
            tracking that fires on the actions that matter, values attached to them,
            and reporting that separates{' '}
            cost per client from what a signed client actually costs.{' '}
            <strong>
              Those two numbers frequently point in opposite directions, and the gap
              between them is where budgets quietly disappear.
            </strong>
          </p>
          <p>
            Then the account gets rebuilt around what the data actually shows rather
            than what the previous structure assumed.
          </p>
        </div>
      </Section>

      <Section label="The fit">
        <h2 className="pm2-h2">Businesses where one customer is worth four or five figures.</h2>
        <FitSlats />
        <div className="pm2-prose" style={{ marginTop: '2.25rem' }}>
          <p>
            The common thread is that volume is the wrong goal. Most accounts are
            optimised to produce{' '}
            four of the right ones, because the first number is the one the
            reporting rewards.
          </p>
        </div>
      </Section>

      <Section label="The audit">
        <h2 className="pm2-h2">We will look at the account and tell you what we see.</h2>
        <div className="pm2-prose">
          <p>
            If you are already spending, send exports for whatever period you are
            comfortable sharing. No charge and no obligation attached to it. If it
            turns out everything is running well, we will say so. That happens
            occasionally and it is a useful thing to know.
          </p>
        </div>
        <div className="pm2-exhibit"><AuditPreview /></div>
        <Verdict />
        {/* The strongest offer on the page was made here and then dropped:
            no charge, no obligation, and nothing to press. */}
        <p className="pm2-audit-cta">
          <Link href="/audit" className="pm2-cta-btn">
            Request the audit <span aria-hidden="true">&rarr;</span>
          </Link>
        </p>
      </Section>

      <Section label="The cadence">
        <h2 className="pm2-h2">How your account gets run.</h2>

        {/* The commitments were three paragraphs at the bottom of the page,
            which is where a buyer deciding whether these people are serious
            never reaches. Same claims, set as standards you can scan. */}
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
            Most of the work is small and continuous. Accounts get looked at{' '}
            several times a week: search terms, bids, creative fatigue, budget that stopped earning its
            place. None of it is dramatic on any given day, and all of it compounds
            over a quarter.
          </p>
        </div>

        {/* The paragraph describes a month and the right third of this
            section was empty, so the month is drawn instead of only
            described. Continuous work on top, the fixed points under
            it, which is the actual shape of the arrangement. */}
        <figure className="pm2-month">
          <figcaption className="pm2-month-cap">A month</figcaption>
          <div className="pm2-month-run">
            <span className="pm2-month-run-label">Account worked, several times a week</span>
          </div>
          <ol className="pm2-month-marks">
            <li><b>Wk 1</b><span>Search terms, bids</span></li>
            <li><b>Wk 2</b><span>Creative fatigue</span></li>
            <li><b>Wk 3</b><span>Budget reallocation</span></li>
            <li className="is-report"><b>Wk 4</b><span>Written report</span></li>
          </ol>
          <p className="pm2-month-note">
            Anything meaningful in between reaches you then, not four weeks later.
          </p>
        </figure>
        </div>
      </Section>

      {/* Out of the margin-label template on purpose. Eight sections in
          a row shaped the same way is what made this page read as flat,
          and these two are the ones that gain most from the full width:
          a list of five things, and the plainest sentence on the page. */}
      <section className="pm2-band">
        <div className="pm2-wrap">
          <p className="pm2-band-label">The limits</p>
          <h2 className="pm2-band-h">What we do not do.</h2>
          <ul className="pm2-nots">
            {NOT.map(v => (
              <li key={v}>
                <span className="pm2-nots-x" aria-hidden="true" />
                {v}
              </li>
            ))}
          </ul>
          <p className="pm2-band-note">
            All useful, none of it ours. Paid media is a full discipline on its own,
            and the shops that claim all of it are usually doing one thing properly.
            If you need the rest, we would rather point you at someone good than
            pretend.
          </p>
        </div>
      </section>

      <section className="pm2-band pm2-band-say">
        <div className="pm2-wrap">
          <p className="pm2-band-label">How we protect the work</p>
          <blockquote className="pm2-say">
            The client list is capped on purpose. When we are full, we say so
            rather than stretch an account thin.
          </blockquote>
          <p className="pm2-band-note">
            Attention is the thing that runs out first, long before hours do. Most
            shops solve a full roster by adding a junior and a status call. We solve
            it by not taking the account until there is room to run it properly, which
            is the only version of this that holds up over a year.
          </p>
        </div>
      </section>

      <Section label="The software">
        <h2 className="pm2-h2">Where ReCapture comes in.</h2>
        <div className="pm2-prose">
          <p>
            This site is mostly about a piece of software, so it is worth explaining
            how the two relate. ReCapture exists because of the consulting work, not
            alongside it.
          </p>
          <p>
            After a decade of buying media I kept running into the same wall: every
            number an ad platform learns from starts at the moment somebody presses
            submit. The people who filled in half a form and left were invisible to
            every system, the CRM and the analytics and{' '}
            the algorithm you are paying to learn. So the campaigns were being optimised against a fraction of
            real demand, and there was no way to fix that from inside an ad account.
            It had to be built.
          </p>
        </div>
        <div className="pm2-exhibit"><PhaseFlow /></div>
        <p className="pm2-caption">
          The order matters. Installing recovery software on top of broken tracking
          captures nothing useful and tells you nothing true. The plumbing comes
          first.
        </p>
      </Section>

      <section className="pm2-cta">
        <div className="pm2-wrap">
          <h2 className="pm2-cta-h">Want an outside read on your account?</h2>
          <p className="pm2-cta-sub">
            Send exports for whatever period you are comfortable sharing. You will get
            the teardown and the strategy back, at no cost and with nothing attached.
          </p>
          <Link href="/audit" className="pm2-cta-btn">
            Request the audit <span aria-hidden="true">&rarr;</span>
          </Link>
          {/* The writing is the same argument at length, and until now there
              was no address for it: the blog filtered by subject in client
              state, so "everything on paid media" was not a page. */}
          <p className="pm2-cta-more">
            Or read the thinking first:{' '}
            <Link href="/blog/topic/paid-media">everything we have written about paid media</Link>
          </p>
        </div>
      </section>

      <Footer />
    </div>
    </SelfAudit>
  )
}
