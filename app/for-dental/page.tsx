import IndustryLanding, {type Industry} from '../IndustryLanding'
import RelatedPages from '../components/RelatedPages'
import Footer from '../components/Footer'

const data:Industry = {
  "audience": "Dental Practices",
  "headline": "A missed request.",
  "accent": "An open chair.",
  "intro": "A prospective patient leaves your new patient form unfinished. ReCapture helps your front desk offer an appointment and track the visit through payment.",
  "result": "$220 collected for a first visit",
  "story": {
    "name": "Noah Park",
    "source": "Google Ads",
    "form": "New patient visit",
    "ask": "Would you like our next opening?",
    "reply": "Is Thursday morning free?",
    "booked": "First visit booked",
    "time": "8:30 AM",
    "amount": 220,
    "label": "Payment logged",
    "outcome": "First visit held",
    "finalStep": "Paid",
    "when": "Thursday"
  },
  "team": "From a first inquiry|to a first visit.",
  "steps": [
    [
      "Review the callback list.",
      "Noah started the appointment form on Sunday night. Check his preferred contact method before the first call."
    ],
    [
      "Offer an open chair.",
      "Confirm an appointment time. Use your practice’s secure intake process for insurance and medical history."
    ],
    [
      "Track actual payments.",
      "Record what the practice collected for the first visit. Keep pending claims and potential future treatment separate."
    ]
  ],
  "unit": "first visit",
  "plural": "first visits",
  "profit": 100,
  "count": 48,
  "closing": "Make the next new patient easier to reach.",
  "faq": [
    [
      "Should I enter the full treatment plan?",
      "For this first-visit example, enter the profit from that visit alone. Exclude treatment that has yet to take place."
    ],
    [
      "What belongs in the first message?",
      "Keep the invitation focused on scheduling. Direct patient questions and insurance details to your practice’s approved channels."
    ]
  ],
  "health": true
}
const title="Form Abandonment Recovery for Dental Practices | ReCapture"
const description=data.intro
const images=['https://www.userecapture.com/api/og?title=Form%20Recovery&eyebrow='+encodeURIComponent(data.audience)]
export const metadata={
  title,description,alternates:{canonical:'/for-dental'},
  openGraph:{title,description,url:'https://www.userecapture.com/for-dental',siteName:'ReCapture',type:'website',images},
  twitter:{card:'summary_large_image',title,description,images}
}
export default function IndustryPage(){
  return <div style={{background:'#0a0a0b',color:'#fafafa',fontFamily:'var(--font-geist-sans), sans-serif'}}>
    <IndustryLanding data={data}/>
    <RelatedPages page="for-dental"/>
    <Footer/>
  </div>
}
