import IndustryLanding, {type Industry} from '../IndustryLanding'
import RelatedPages from '../components/RelatedPages'
import Footer from '../components/Footer'

const data:Industry = {
  "audience": "Med Spas",
  "headline": "They checked times.",
  "accent": "Fill the opening.",
  "intro": "A new guest starts a booking request after hours. ReCapture saves the contact details they entered so your front desk can offer an available appointment.",
  "result": "$450 collected for a completed visit",
  "story": {
    "name": "Maya Reed",
    "source": "Instagram",
    "form": "Booking request",
    "ask": "Would Thursday at noon work?",
    "reply": "Yes, please save that time.",
    "booked": "Visit booked",
    "time": "12:00 PM",
    "amount": 450,
    "label": "Visit payment",
    "outcome": "Visit completed",
    "finalStep": "Paid",
    "when": "Thursday"
  },
  "team": "Help your front desk|fill an open slot.",
  "steps": [
    [
      "Check the calendar.",
      "Maya found your studio on Instagram. Check her contact preferences and look for a time your team can offer."
    ],
    [
      "Confirm the appointment.",
      "Offer a specific opening. Keep the first message about availability and handle service questions through your usual intake process."
    ],
    [
      "Record the visit.",
      "When Maya checks out, log the payment against the original inquiry. Compare what each campaign brought in."
    ]
  ],
  "unit": "visit",
  "plural": "visits",
  "profit": 250,
  "count": 20,
  "closing": "Give tomorrow’s openings a chance to fill.",
  "faq": [
    [
      "What if the guest cancels?",
      "Keep the booking status separate from payment. If you issue a refund, record it against the original payment."
    ],
    [
      "How do I account for product costs?",
      "Subtract supplies, provider compensation and other direct costs from the amount collected before entering profit per visit."
    ]
  ],
  "health": true
}
const title="Form Abandonment Recovery for Med Spas | ReCapture"
const description=data.intro
const images=['https://www.userecapture.com/api/og?title=Form%20Recovery&eyebrow='+encodeURIComponent(data.audience)]
export const metadata={
  title,description,alternates:{canonical:'/for-med-spas'},
  openGraph:{title,description,url:'https://www.userecapture.com/for-med-spas',siteName:'ReCapture',type:'website',images},
  twitter:{card:'summary_large_image',title,description,images}
}
export default function IndustryPage(){
  return <div style={{background:'#0a0a0b',color:'#fafafa',fontFamily:'var(--font-geist-sans), sans-serif'}}>
    <IndustryLanding data={data}/>
    <RelatedPages page="for-med-spas"/>
    <Footer/>
  </div>
}
