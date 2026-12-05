'use client'

import './integrity-watch.css'

/* The one claim in this section that had no object in it.
   "An install that quietly stops working looks exactly like a quiet week"
   is a shape, and the shape is two lines: the one that keeps moving and
   the one that stops. Nothing on the page raises an error while it
   happens, which is the whole point, so the panel stays calm through the
   flatline and only names it at the end.

   No figures on it. The site already carries one illustrated table with
   a disclaimer; a second set of invented numbers is not worth the
   credibility. Two labelled lines carry the story without them. */

const VISITORS =
  'M40,62 L85,54 L130,58 L175,47 L220,52 L265,60 L310,49 L355,56 L400,44 L445,51 L490,46 L535,55 L580,48'

const CAPTURES =
  'M40,114 L85,106 L130,110 L175,99 L220,104 L265,112 L310,101 L326,104 L342,150 L580,150'

export default function IntegrityWatch() {
  return (
    <div
      className="iw"
      role="img"
      aria-label="Two lines over time. Visitors keeps its normal shape. Captures tracks it, then drops to zero on the day a consent gate is added, and stays there. Nothing raises an error. A check later names the cause: the script is present on every page and never loads."
    >
      <div className="iw-bar">
        <span className="iw-dots" aria-hidden="true">
          <i /><i /><i />
        </span>
        <span className="iw-bar-t">Capture health</span>
        <span className="iw-pill">
          <span className="iw-pill-calm">All clear</span>
          <span className="iw-pill-alert">Capture stopped</span>
        </span>
      </div>

      <div className="iw-plot">
        <svg viewBox="0 0 600 190" preserveAspectRatio="none" aria-hidden="true">
          {/* The reveal is a clip sweeping left to right, not a dashed
              stroke. preserveAspectRatio="none" scales x and y by different
              amounts, and under a non-uniform scale a dash pattern stops
              matching pathLength, so a dash-drawn line stopped three
              quarters of the way across and never reached the right edge.
              A clip is immune to that, both lines advance at the same rate
              in x, and for a series read over time it is the truer gesture. */}
          <defs>
            <clipPath id="iw-sweep-clip" clipPathUnits="userSpaceOnUse">
              <rect className="iw-sweep" x="0" y="0" width="600" height="190" />
            </clipPath>
          </defs>

          <line className="iw-base" x1="40" y1="150" x2="580" y2="150" />

          <g clipPath="url(#iw-sweep-clip)">
            <path className="iw-line iw-vis" d={VISITORS} />
            <path className="iw-line iw-cap" d={CAPTURES} />
          </g>

          <g className="iw-mark">
            <line x1="334" y1="18" x2="334" y2="162" />
            <circle cx="334" cy="150" r="4" />
          </g>
        </svg>

        <span className="iw-key iw-key-vis">Visitors</span>
        <span className="iw-key iw-key-cap">Captures</span>
        <span className="iw-flag">Consent gate added</span>
      </div>

      <div className="iw-foot">
        <span className="iw-foot-calm">
          Traffic normal. Nothing on your site raises an error.
        </span>
        <span className="iw-foot-alert">
          Script present on every page, never loads. Found the same day, not a month later.
        </span>
      </div>
    </div>
  )
}
