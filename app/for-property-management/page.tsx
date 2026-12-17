import IndustryLanding, {type Industry} from '../IndustryLanding'
import RelatedPages from '../components/RelatedPages'
import Footer from '../components/Footer'

const data:Industry = {
  "audience": "Property Management",
  "headline": "They liked the unit.",
  "accent": "Show it to them.",
  "intro": "A renter leaves your tour form before picking a time. ReCapture saves their contact details so your leasing team can follow up while the unit is available.",
  "result": "$2,400 monthly rent on a signed lease",
  "story": {
    "name": "Jordan Price",
    "source": "Google Ads",
    "form": "Apartment tour",
    "ask": "Still interested in a tour?",
    "reply": "Yes, after work Thursday.",
    "booked": "Tour booked",
    "time": "5:30 PM",
    "amount": 2400,
    "label": "Monthly rent",
    "outcome": "Lease signed",
    "finalStep": "Signed",
    "when": "Next week"
  },
  "team": "From an open unit|to a signed lease.",
  "steps": [
    [
      "Check availability.",
      "Jordan visited the two-bedroom floor plan. Confirm that the unit is still available and check the current rent."
    ],
    [
      "Schedule the walkthrough.",
      "Offer a tour time, confirm the meeting point and let the leasing agent know when Jordan will arrive."
    ],
    [
      "Tie the lease to its source.",
      "Record the signed lease against the original inquiry. Compare the campaigns that bring in renters who sign."
    ]
  ],
  "unit": "lease",
  "plural": "leases",
  "profit": 1000,
  "count": 5,
  "closing": "Turn the next tour request into a conversation.",
  "faq": [
    [
      "Is the full rent my profit per lease?",
      "Use the incremental profit your business retains after direct costs. For a management company that could be the net leasing fee."
    ],
    [
      "What if the apartment is already leased?",
      "Check current availability before following up. Offer an available floor plan or a waitlist if the renter is interested."
    ]
  ],
  "health": false
}
const title="Form Abandonment Recovery for Property Management | ReCapture"
const description=data.intro
const images=['https://www.userecapture.com/api/og?title=Form%20Recovery&eyebrow='+encodeURIComponent(data.audience)]
export const metadata={
  title,description,alternates:{canonical:'/for-property-management'},
  openGraph:{title,description,url:'https://www.userecapture.com/for-property-management',siteName:'ReCapture',type:'website',images},
  twitter:{card:'summary_large_image',title,description,images}
}
export default function IndustryPage(){
  return <div style={{background:'#0a0a0b',color:'#fafafa',fontFamily:'var(--font-geist-sans), sans-serif'}}>
    <IndustryLanding data={data}/>
    <RelatedPages page="for-property-management"/>
    <Footer/>
  </div>
}
