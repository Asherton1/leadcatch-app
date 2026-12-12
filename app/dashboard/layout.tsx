/**
 * The stored theme is applied here, before the browser paints anything.
 * Setting it from a React effect instead would show the default theme for
 * a frame first, which on a dark-to-light switch is a white flash in the
 * face of somebody who chose light precisely to avoid being flashed at.
 */
const applyTheme = `
(function () {
  try {
    var saved = localStorage.getItem('recapture-theme');
    var system = window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
    document.documentElement.dataset.theme = saved === 'light' || saved === 'dark' ? saved : system;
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
