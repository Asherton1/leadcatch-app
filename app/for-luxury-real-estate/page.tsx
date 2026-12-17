import IndustryLanding, {type Industry} from '../IndustryLanding'
import RelatedPages from '../components/RelatedPages'
import Footer from '../components/Footer'

const data:Industry = {
  "audience": "Luxury Real Estate",
  "headline": "They found the view.",
  "accent": "Book the showing.",
  "intro": "A buyer leaves your private tour request unfinished. ReCapture saves the contact details they entered so your agent can offer a time to see the property.",
  "result": "$1.8M closing price before commissions",
  "story": {
    "name": "Elena Cruz",
    "source": "Google Ads",
    "form": "Private showing",
    "ask": "Would you like a private tour?",
    "reply": "Thursday afternoon works.",
    "booked": "Showing booked",
    "time": "3:00 PM",
    "amount": 1800000,
    "label": "Sale price",
    "outcome": "Closing recorded",
    "finalStep": "Closed",
    "when": "45 days later"
  },
  "team": "From a waterfront listing|to the closing table.",
  "steps": [
    [
      "Start with the listing.",
      "Elena found a waterfront residence through a search ad. Open her inquiry and check the listing page she visited."
    ],
    [
      "Offer a private tour.",
      "Once she confirms a time, send the arrival details and let the listing agent know who to expect."
    ],
    [
      "Track the closing.",
      "Connect the sale to the original campaign. Record the property price and your commission separately."
    ]
  ],
  "unit": "closing",
  "plural": "closings",
  "profit": 9500,
  "count": 1,
  "closing": "Which listing could bring in your next buyer?",
  "faq": [
    [
      "Should I use the sale price in the calculator?",
      "Use your share of the commission after splits and direct costs. The property price is shown only to illustrate the closing."
    ],
    [
      "What should an agent include in the first reply?",
      "Identify the listing and offer a specific showing time. Give the buyer an easy way to choose another time."
    ]
  ],
  "health": false
}
const title="Form Abandonment Recovery for Luxury Real Estate | ReCapture"
const description=data.intro
const images=['https://www.userecapture.com/api/og?title=Form%20Recovery&eyebrow='+encodeURIComponent(data.audience)]
export const metadata={
  title,description,alternates:{canonical:'/for-luxury-real-estate'},
  openGraph:{title,description,url:'https://www.userecapture.com/for-luxury-real-estate',siteName:'ReCapture',type:'website',images},
  twitter:{card:'summary_large_image',title,description,images}
}
export default function IndustryPage(){
  return <div style={{background:'#0a0a0b',color:'#fafafa',fontFamily:'var(--font-geist-sans), sans-serif'}}>
    <IndustryLanding data={data}/>
    <RelatedPages page="for-luxury-real-estate"/>
    <Footer/>
  </div>
}
