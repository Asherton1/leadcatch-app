/**
 * Plan data, shared by the pricing page and the trial page so the two
 * cannot drift apart. Previously each held its own copy of this list.
 */

const FEATURE_INFO: Record<string, string> = {
  'Measurement integrity, checked continuously': 'We load your site the way a visitor would and confirm ReCapture is really running on every page that has a form, that nothing is blocking it, and that captures are still arriving. If it stops, you hear it from us rather than from a quiet month.',
  'Intent-weighted conversion signals to Meta and Google': 'Every inquiry that showed real intent goes back to Meta and Google as a server-side conversion event, hashed and deduplicated against your existing pixel. Each one carries a value reflecting how far the person actually got, so the algorithm learns hardest from your strongest prospects. Somebody returning for the third time does not look like a bounce.',
  'Closed-won attribution, so you see cost per client': 'When a captured inquiry becomes a paying customer, the real revenue goes back to Meta and Google, and your reporting shows what a signed client costs rather than what a form fill costs. Those two numbers usually point in opposite directions.',
  'AI voice callback (beta) and recovery emails': 'Recovery emails go out from your own sender name on your own timing. The AI voice agent calls a high-intent inquiry within sixty seconds and is in beta: built and tested, not yet run on live traffic. Both are off until you switch them on, and both respect quiet hours and your do-not-contact list.',
  'Alerts wherever your team already works': 'Text, Slack or your own webhook the moment a high-intent inquiry abandons, with the name and contact details attached. Sender name, branding and send delay are all yours to set.',
  'Meta CAPI + Google Ads conversion signals': 'Recovered inquiries go back to Meta and Google as server-side conversion events, hashed and deduplicated against your existing pixel so nothing double counts.',
  'Intent-weighted conversion values': 'Someone who filled five fields is worth more than someone who filled two. Each event carries a value reflecting how far they actually got.',
  'Returning visitor detection': 'Spots when the same person starts your form more than once across days or weeks, and weights their score accordingly.',
  'Breakpoint form diagnostics': 'Shows which field your form loses people on, split by mobile and desktop, using the sessions that never submitted.',
  'Leak Map': 'Records every way an inquiry leaves without becoming a lead, including phone number taps and booking pages opened and closed, not just abandoned forms.',
  'Exclusion signals to Meta and Google': 'Bots, instant bounces and leads you mark as junk are sent back so the platforms stop optimising toward that pattern. Google retracts the conversion outright.',
  'Response Guard': 'Puts a clock on every high-intent inquiry. If nobody has marked it contacted, the alerts escalate at five, fifteen and thirty minutes, with the value of the lead attached. The clock only runs during your own opening hours.',
  'Finish Anywhere': 'When somebody abandons your form after giving a phone number, we text them the question they stalled on. They reply in plain words and the answer lands on the lead. No link, no going back to your site. Requires a consent line on your form.',
  'Closed-won attribution back to ad platforms': 'When a recovered lead becomes a customer, the real revenue goes back to Meta and Google so campaigns optimise toward money rather than form fills.',
  'Channel and campaign attribution reporting': 'Every captured inquiry traced to the channel and campaign that produced it, including untagged and Local Services traffic.',
  'One website, every page and form included': 'No per-form or per-page limits. One script tag covers the whole site, subdomains included.',
  'Full session journey per lead': 'See every page someone visited before they started your form, in order, with time on each.',
  'AI voice callback within 60 seconds': 'An AI agent calls the abandoned lead back and identifies itself as automated. Currently in beta.',
  'Automated lead recovery emails': 'A branded email goes out on your behalf on whatever delay you set, from your own sender name.',
  'Instant SMS lead alerts': 'A text to your team the moment a high-intent inquiry abandons, with the name and contact details attached.',
  'Instant Slack lead alerts': 'Lead alerts posted straight into your team channel, with one-click actions.',
  'Custom sender name & branding': 'Recovery emails come from your business, not from us. Your logo, your colours, your reply-to address.',
  'Configurable send delay timing': 'Choose how long to wait before recovery fires. Immediate for high-intent categories, longer where a fast follow-up would feel intrusive.',
  'Outbound webhooks (Zapier, Make)': 'Push every captured lead to any endpoint in real time, or into Zapier and Make for anything else you run.',
  'Weekly reports with trend analytics': 'A weekly summary of what was captured, what was recovered, and how it moved against previous weeks.',
  'HIPAA-ready data handling + BAA available': 'Contact fields only, never free text. Sensitive fields are excluded at the code level. A Business Associate Agreement is available on request for any plan.',
  'Priority support': 'Direct access rather than a ticket queue, with same-day response on anything blocking.',
  'Everything in Pro': 'Every capability from the Pro plan, applied across all of your locations.',
  'One dashboard across every location': 'All sites in one view, with the ability to drill into any single location without switching accounts.',
  'HIPAA BAA included': 'A Business Associate Agreement executed as part of onboarding rather than something you have to ask for.',
  'Unlimited websites & locations': 'No cap on sites within your plan tier. Add a location without adding a subscription.',
  'Centralized multi-location dashboard': 'Rolled-up numbers across every site, with attention flags on the locations that have inquiries waiting.',
  'Per-location reporting & analytics': 'Capture and recovery broken out by site, so you can see which locations are converting and which are not.',
  'White-glove onboarding & installation': 'We install the tracker and configure every form ourselves rather than handing you documentation.',
  'Custom-branded recovery emails per site': 'Each location sends under its own name and branding, not a single corporate template.',
  'Free Form Audit reports for your clients': 'A written audit of any form on your sites, covering what it captures, where it leaks, and what to change.',
  'Executive roll-up reports': 'A single report across every location, built for someone who needs the number rather than the detail.',
  'Dedicated account manager': 'One named person who knows your account, rather than whoever picks up the ticket.',
}

export const PRO_FEATURES: string[] = [
        'Exclusion signals to Meta and Google',
        'Intent-weighted conversion signals to Meta and Google',
        'Breakpoint form diagnostics',
        'Measurement integrity, checked continuously',
        'Closed-won attribution, so you see cost per client',
        'Channel and campaign attribution reporting',
        'Finish Anywhere',
        'Response Guard',
        'AI voice callback (beta) and recovery emails',
        'Alerts wherever your team already works',
        'HIPAA-ready data handling + BAA available',
]

export const GROUP_FEATURES: string[] = [
        'Everything in Pro',
        'Unlimited websites & locations',
        'Centralized multi-location dashboard',
        'Per-location reporting & analytics',
        'Executive roll-up reports',
        'HIPAA BAA included',
        'White-glove onboarding & installation',
        'Dedicated account manager',
]

export { FEATURE_INFO }
