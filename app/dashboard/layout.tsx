/**
 * The stored theme is applied here, before the browser paints anything.
 * Setting it from a React effect instead would show the default for a frame
 * first, and a frame of white at eleven at night is the whole thing we are
 * avoiding.
 *
 * Dark is the default, deliberately, rather than following the operating
 * system. Somebody opening this on a phone in bed should not be flashed
 * just because their laptop is set to light. Light is a choice people make
 * once, and it is remembered per browser from then on.
 */
const applyTheme = `
(function () {
  try {
    var saved = localStorage.getItem('recapture-theme');
    document.documentElement.dataset.theme = saved === 'light' ? 'light' : 'dark';
  } catch (e) {
    document.documentElement.dataset.theme = 'dark';
  }
})();
`

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: applyTheme }} />
      {children}
    </>
  )
}
