import IndustryLanding, {type Industry} from '../IndustryLanding'
import RelatedPages from '../components/RelatedPages'
import Footer from '../components/Footer'

const data:Industry = {
  "audience": "Plastic Surgery",
  "headline": "A private question.",
  "accent": "A discreet reply.",
  "intro": "Someone starts a consultation request and stops. ReCapture helps your coordinator follow up without putting procedure details in the first message.",
  "result": "$250 consultation fee received",
  "story": {
    "name": "Avery Bell",
    "source": "Google Ads",
    "form": "Consultation request",
    "ask": "Would you like a call from our office?",
    "reply": "Yes, Thursday morning.",
    "booked": "Consultation booked",
    "time": "9:30 AM",
    "amount": 250,
    "label": "Fee received",
    "outcome": "Consultation held",
    "finalStep": "Paid",
    "when": "Thursday"
  },
  "team": "Keep the first contact|about scheduling.",
  "steps": [
    [
      "Check the request.",
      "Review the contact details Avery shared and the preferred way to reach them. Keep clinical questions in your practice’s intake system."
    ],
    [
      "Offer a time to talk.",
      "A coordinator can suggest a private call and confirm a time before discussing the reason for the visit."
    ],
    [
      "Count the consultation.",
      "Record the fee once it arrives. Track a later procedure separately so a booking never inflates collected revenue."
    ]
  ],
  "unit": "consultation",
  "plural": "consultations",
  "profit": 150,
  "count": 36,
  "closing": "Give your coordinator a clearer callback list.",
  "faq": [
    [
      "Does a consultation count as a procedure?",
      "No. This example tracks the consultation fee only. Your practice can record subsequent services separately."
    ],
    [
      "What should we test before launch?",
      "Use fictional contact details to check your field selection, messages and recipients. Review privacy requirements with your practice before using patient data."
    ]
  ],
  "health": true
}
const title="Form Abandonment Recovery for Plastic Surgery | ReCapture"
const description=data.intro
const images=['https://www.userecapture.com/api/og?title=Form%20Recovery&eyebrow='+encodeURIComponent(data.audience)]
export const metadata={
  title,description,alternates:{canonical:'/for-plastic-surgery'},
  openGraph:{title,description,url:'https://www.userecapture.com/for-plastic-surgery',siteName:'ReCapture',type:'website',images},
  twitter:{card:'summary_large_image',title,description,images}
}
export default function IndustryPage(){
  return <div style={{background:'#0a0a0b',color:'#fafafa',fontFamily:'var(--font-geist-sans), sans-serif'}}>
    <IndustryLanding data={data}/>
    <RelatedPages page="for-plastic-surgery"/>
    <Footer/>
  </div>
}
