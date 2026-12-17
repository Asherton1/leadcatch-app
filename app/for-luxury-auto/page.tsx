import IndustryLanding, {type Industry} from '../IndustryLanding'
import RelatedPages from '../components/RelatedPages'
import Footer from '../components/Footer'

const data:Industry = {
  "audience": "Luxury Auto",
  "headline": "They found the car.",
  "accent": "Book the drive.",
  "intro": "A shopper leaves a test drive request unfinished. ReCapture helps your sales team follow up on the exact vehicle and trace a sale back to the original ad.",
  "result": "$96,500 vehicle sale price before costs",
  "story": {
    "name": "Daniel Cole",
    "source": "Google Ads",
    "form": "Test drive request",
    "ask": "Can I set up a test drive?",
    "reply": "Thursday at 4 would be great.",
    "booked": "Test drive booked",
    "time": "4:00 PM",
    "amount": 96500,
    "label": "Vehicle price",
    "outcome": "Vehicle sold",
    "finalStep": "Sold",
    "when": "Saturday"
  },
  "team": "From the inventory page|to the handover.",
  "steps": [
    [
      "Confirm the vehicle.",
      "Daniel arrived on a coupe listing from a search ad. Verify the stock number and availability with the showroom."
    ],
    [
      "Make the drive easy.",
      "Offer a time, confirm who will meet Daniel and have the vehicle ready when he arrives."
    ],
    [
      "Trace the sale.",
      "Connect the completed deal to the original inquiry. Compare the campaigns that led to showroom visits and deliveries."
    ]
  ],
  "unit": "sale",
  "plural": "sales",
  "profit": 3000,
  "count": 2,
  "closing": "Get the next shopper behind the wheel.",
  "faq": [
    [
      "Which number should I use for a sale?",
      "Use the profit the dealership retains after vehicle acquisition and direct selling costs. The sale price in the example is the customer transaction amount."
    ],
    [
      "What happens if the car sells first?",
      "Check availability before reaching out. Ask whether the shopper wants to see a comparable vehicle or hear about incoming inventory."
    ]
  ],
  "health": false
}
const title="Form Abandonment Recovery for Luxury Auto | ReCapture"
const description=data.intro
const images=['https://www.userecapture.com/api/og?title=Form%20Recovery&eyebrow='+encodeURIComponent(data.audience)]
export const metadata={
  title,description,alternates:{canonical:'/for-luxury-auto'},
  openGraph:{title,description,url:'https://www.userecapture.com/for-luxury-auto',siteName:'ReCapture',type:'website',images},
  twitter:{card:'summary_large_image',title,description,images}
}
export default function IndustryPage(){
  return <div style={{background:'#0a0a0b',color:'#fafafa',fontFamily:'var(--font-geist-sans), sans-serif'}}>
    <IndustryLanding data={data}/>
    <RelatedPages page="for-luxury-auto"/>
    <Footer/>
  </div>
}
