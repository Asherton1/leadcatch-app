'use client'

import './signal-chain.css'

/* Four states of the same demand, in order. This was four columns, each
   holding a title and a "Read more" that hid a 40-word paragraph. On a
   900px stage that gave four 210px boxes with nothing in them: the reader
   saw four labels and four identical disclosures, and the chain the copy
   describes - what they see, what they miss, what we do, what you see -
   was invisible until you clicked four times. Opened, a 210px column set
   the body three words to a line.

   It is a sequence, so it is set as one: a row each, label left, substance
   right, every word on the page. The third row is the turn in the story and
   is the only one marked. */
const ROWS = [
  {
    id: 'see',
    kicker: 'Today',
    title: 'What they see',
    body: 'The people who finished. Every optimization decision, every lookalike audience, every dollar of budget gets made from that group alone.',
  },
  {
    id: 'miss',
    kicker: 'The gap',
    title: 'What they miss',
    body: 'Everyone who typed their name, their email, their phone number, and then got pulled away. Real intent, demonstrated and then invisible.',
  },
  {
    id: 'do',
    kicker: 'ReCapture',
    title: 'What we do',
    body: 'We send them to Meta and Google as server-side conversion events: hashed, deduplicated against your existing pixel, and weighted by how much intent each one showed. A third-time returner does not look like a bounce.',
    turn: true,
  },
  {
    id: 'you',
    kicker: 'Your dashboard',
    title: 'What you see',
    body: 'Every inquiry attributed to the channel that produced it, whether paid search, paid social, organic, referral or direct, broken out by campaign. Including the ones that never submitted.',
  },
]

export default function SignalCards() {
  return (
    <div className="sch">
      {ROWS.map(r => (
        <div className={'sch-row' + (r.turn ? ' is-turn' : '')} key={r.id}>
          <div className="sch-label">
            <p className="sch-kicker">{r.kicker}</p>
            <p className="sch-title">{r.title}</p>
          </div>
          <p className="sch-body">{r.body}</p>
        </div>
      ))}
    </div>
  )
}
