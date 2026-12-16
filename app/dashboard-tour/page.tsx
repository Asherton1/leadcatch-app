import BlogNav from '../components/BlogNav'
import Footer from '../components/Footer'
import GuidedDashboard from './TourVisuals'
import '../blog/blog.css'
import '../landing.css'

export const metadata = {
  title: 'Dashboard Tour | ReCapture',
  description:
    'Every metric in the ReCapture dashboard, what it measures, and why it matters. Live visitors, field-level drop-off, inquiry timing, recovery funnel, and CSV export.',
  alternates: { canonical: '/dashboard-tour' },
}

export default function DashboardTour() {
  return (
    <>
      <BlogNav />
      <main>
        <style>{`.r5{background:#080809;color:#fafafa;font-family:var(--font-geist-sans),sans-serif;overflow:clip;--heat:#ff8848;--line5:#ffffff20;--ash:#bdbcc4;letter-spacing:-.015em}
.r5 *{box-sizing:border-box}
.r5 :is(p,h1,h2,h3,h4){margin:0}
.r5 :is(h1,h2,h3,h4){text-wrap:balance;line-height:1.02;letter-spacing:-.059em;font-weight:630}
.r5 h1{font-size:clamp(48px,5.85vw,82px)}
.r5 h2{font-size:clamp(36px,4.2vw,61px)}
.r5 h3{font-size:clamp(23px,2.2vw,33px)}
.r5 :is(h1,h2) span{color:#97979f}
.r5 p{font-size:clamp(16px,1.3vw,19px);line-height:1.56;color:var(--ash);text-wrap:pretty}
.r5 a{text-decoration:none;color:inherit}
.r5 :is(button,input,textarea,select){font:inherit;color:inherit}
.r5 button{cursor:pointer}
.r5 :focus-visible{outline:2px solid var(--heat);outline-offset:4px}
.r5 .r5-wrap{width:min(1160px,89%);margin-inline:auto}
.r5 .r5-k{font-size:11px;text-transform:uppercase;letter-spacing:.16em;color:#ff965c;font-weight:630;margin-bottom:19px}
.r5-hero{display:grid;grid-template-columns:1.1fr 1fr;align-items:center;gap:4%;padding:clamp(120px,10vw,162px) 0 clamp(56px,6vw,94px)}
.r5-hero h1+p,.r5 :is(h2,h3)+p{margin-top:21px;max-width:49ch}
.r5 .r5-btn{display:inline-flex;align-items:center;gap:18px;padding:0 22px;min-height:50px;color:#1b0d04;font-weight:610;font-size:15px;letter-spacing:-.015em;border:0;border-radius:6px;background:#ff7938;box-shadow:inset 0 1px #ffbd92,0 7px 22px #fd511425;transition:background .35s,box-shadow .35s}
.r5 .r5-btn:hover{background:#ff965a;box-shadow:0 7px 30px #ff732c45}
.r5-hero .r5-btn,.r5-final .r5-btn{margin-top:28px}
.r5-part{padding:clamp(68px,7vw,114px) 0;border-top:1px solid var(--line5);scroll-margin-top:78px}
.r5-final{text-align:center;background:radial-gradient(ellipse at 50% 120%,#e9561445,transparent 68%);padding:clamp(90px,10vw,155px) 6%}
.r5-final p{margin-inline:auto}
.r5-final h2 span{background:linear-gradient(100deg,#ffbc87,#ff7035);color:transparent;background-clip:text}
.r5-art{width:100%;position:relative;aspect-ratio:1.31;display:grid;place-items:center;isolation:isolate;container-type:inline-size;perspective:900px}
.r5-art:before{content:'';position:absolute;inset:-24%;background:radial-gradient(ellipse closest-side,#ff701925,transparent);z-index:-2}
.r5-art svg{width:100%;overflow:visible}
.r5-art .r5-trace{position:absolute;width:150%;left:-25%;z-index:-1;mask-image:linear-gradient(90deg,transparent,black 28% 76%,transparent)}
.r5-trace g{transform-origin:center;animation:r5-sway 5s ease-in-out infinite alternate}
.r5-trace use{animation:r5-fly 4.7s linear infinite}
@keyframes r5-fly{to{stroke-dashoffset:-100}}
@keyframes r5-sway{from{transform:scaleY(.6) rotate(-3deg)}to{transform:scaleY(1.13) rotate(4deg)}}
@keyframes r5-drift{to{translate:0 -3%;rotate:3deg}}
@keyframes r5-rise{from{opacity:0;translate:0 12px}}
.r5-hero>div:first-child{animation:r5-rise .75s cubic-bezier(.22,.85,.26,1) both}
@media(max-width:800px){.r5-hero{grid-template-columns:1fr;gap:20px;text-align:center;padding:89px 0 54px}.r5-art{grid-row:1;max-width:398px;margin:auto}.r5-hero h1+p{margin-inline:auto}.r5 h1{font-size:clamp(40px,10.9vw,58px)}.r5-part{padding:52px 0}.r5-hero .r5-k{margin-bottom:12px}}
@media(prefers-reduced-motion:reduce){.r5 *,.r5 *:before,.r5 *:after{animation:none!important;transition:none!important}}
.tour8{background:radial-gradient(ellipse 52% 510px at 79% 370px,#ff5e001e,transparent),#080809}
.tour8 .r5-wrap{width:min(89%,1240px)}
.tour8 .opening8,.tour8 .split8,.heading8{display:grid;grid-template-columns:1fr 1.15fr;align-items:center;gap:8%}
.tour8 .opening8{padding:clamp(154px,13vw,212px) 0 clamp(95px,10vw,158px);gap:5%;perspective:1350px}
.tour8 .opening8 h1{font-size:clamp(51px,6vw,88px)!important;line-height:.99!important;letter-spacing:-.063em!important}
.tour8 .opening8 h1 span{display:block;color:transparent;background:linear-gradient(120deg,#ff7037,#ffb479 60%,#ff6624);background-clip:text}
.tour8 .opening8 h1+p,.tour8 .split8 p:not(.r5-k){margin:22px 0 0;max-width:45ch}
.tour8 .opening8 .r5-btn{margin-top:31px}
.tour8 a.demo8{display:inline-block;margin:19px 0 0 24px;font-size:15px;color:#e1dfe3}
.tour8 a.demo8:hover{color:#ff955c}
.tour8 .r5-btn span{font-size:20px;animation:down8 1.8s ease-in-out infinite}
@keyframes down8{50%{transform:translateY(3px)}}
.tour8 .glass8{position:relative;isolation:isolate;min-width:0;border:1px solid transparent;border-radius:22px;background:linear-gradient(150deg,#222225,#111114 55%,#151315) padding-box,linear-gradient(132deg,#ffffff57,#ffffff19 40%,#ff80376b 85%,#ffffff25) border-box;box-shadow:0 28px 64px -32px #000e,inset 0 1px #ffffff09;padding:clamp(24px,2.45vw,38px)}
.device8{position:relative;transform-style:preserve-3d;animation:desk8 10s ease-in-out infinite alternate}
.device8:before,.device8:after{content:'';position:absolute;inset:3% 0 -2%;border:1px solid #ffba8055;border-radius:24px;background:linear-gradient(155deg,#22130c,#fd7132 75%,#562408);transform:translateZ(-21px) translate(13px,8px);box-shadow:0 0 68px #ff651a30}
.device8:after{transform:translateZ(-45px) translate(28px,17px);background:linear-gradient(135deg,#504540,#120f0d 66%,#7b3318)}
@keyframes desk8{from{transform:rotateY(-10deg) rotateX(5deg) rotateZ(1.4deg) translateY(6px)}to{transform:rotateY(-4deg) rotateX(2deg) rotateZ(-.8deg) translateY(-7px)}}
.tour8 small{display:block;font-size:14px;color:#bcbac3;letter-spacing:-.012em}
.row8{display:flex;justify-content:space-between;align-items:center;gap:12px}
.row8 strong{font-size:18px;font-weight:600;letter-spacing:-.04em}
.row8 em{font-size:26px;color:#ff7d3c;font-style:normal;vertical-align:-1px}
.heroStats8,.results8{display:flex;gap:12%;margin:29px 0 0}
.heroStats8 b,.results8 strong{font-weight:590;letter-spacing:-.059em;line-height:1.16;font-size:clamp(32px,3.4vw,54px);display:block;margin:5px 0 0}
.heroStats8 div:last-child b,.tour8 .row8 h3,.results8 div:last-child strong{color:#ff9758}
.lines8{display:block;width:100%;overflow:visible;margin:10px 0 22px}
.race8{animation:dash8 4.8s linear infinite}
@keyframes dash8{to{stroke-dashoffset:-100}}
.beacon8{animation:beacon8 2.4s ease-in-out infinite}
@keyframes beacon8{50%{opacity:.35}}
.person8{display:grid;grid-template-columns:1fr 1fr auto;border-top:1px solid #ffffff16;padding:15px 10px;align-items:center;font-size:15px;color:#b7b7bf;transition:color .8s,background-color .8s}
.person8 b,.person8 strong{font-weight:535}
.person8 strong{font-variant-numeric:tabular-nums}
.person8.lit8{background-color:#ff743818;color:#ffa56e}
.device8 .row8:nth-of-type(3){margin-bottom:13px}
.tour8 .r5-part{scroll-margin-top:75px}
.tour8 h2{font-size:clamp(37px,4.1vw,60px)!important;line-height:1.04!important}
.tour8 h3{font-size:clamp(27px,2.55vw,39px)!important}
.heading8{grid-template-columns:1.25fr .9fr;align-items:end}
.board8{margin-top:48px}
.tour8 select{font:inherit;color:#eee;background:#151517;border:1px solid #ffffff2e;padding:10px 12px;border-radius:6px;font-size:15px;max-width:55%}
.tour8 button{border:none;background:transparent;font:inherit;color:inherit}
.metrics8{display:grid;grid-template-columns:repeat(5,1fr);gap:1px;margin:28px 0;border-block:1px solid #ffffff20}
.metrics8 button{padding:22px 12px;text-align:left;border-right:1px solid #ffffff12;transition:background .45s}
.metrics8 button:nth-child(5n){border-right:0}
.metrics8 button:nth-child(-n+5){border-bottom:1px solid #ffffff15}
.metrics8 button strong{display:block;font-size:clamp(22px,2.26vw,36px);font-weight:575;letter-spacing:-.048em;margin-top:8px}
.metrics8 button[aria-pressed=true],.metrics8 button:hover{background:#ff813914;color:#ff995e}
.tour8 .readout8{display:flex;align-items:center;justify-content:space-between;gap:25px;min-height:80px}
.readout8 b{font-size:20px;font-weight:565;letter-spacing:-.035em}
.tour8 .readout8 p{font-size:16px;margin-top:5px}
.tour8 .export8,.queue8 button{color:#ff9d65;font-size:15px;padding:14px 0;white-space:nowrap}
.tour8 p.note8{font-size:14px;color:#adacb4;margin-top:21px}
.tour8 .queue8 .row8{padding-bottom:28px}
.queue8 h3{margin-top:9px}
.task8{display:grid;grid-template-columns:1.35fr 1fr auto;align-items:center;padding:16px 0;gap:10px;border-top:1px solid #ffffff25;transition:color .4s}
.task8 b{font-weight:550;font-size:19px;letter-spacing:-.025em}
.task8 small{margin-top:5px}
.task8 button{border:1px solid #ffffff30;border-radius:6px;padding:12px 16px;min-width:110px;transition:background .35s}
.task8 button:hover{background:#ff783318}
.task8.worked8{color:#999}
.strip8{display:grid;position:relative;border-bottom:1px solid #ffffff24}
.tour8 .strip8 button{position:relative;padding:17px 0;letter-spacing:-.018em;font-weight:545;font-size:16px;color:#bebdc3;transition:color .45s}
.strip8 button:is(:hover,[aria-pressed=true]){color:#ffab79}
.strip8>i{position:absolute;bottom:-1px;height:100%;background:linear-gradient(transparent,#ff742a1f);border-bottom:2px solid #ff843e;transition:transform .62s cubic-bezier(.24,.9,.22,1)}
.tour8 .report8{min-height:378px;padding:42px 2% 14px;grid-template-columns:1fr 1fr}
.report8 h3{margin-top:14px}
.report8 .strip8{margin-top:22px;max-width:264px}
.bar8{margin:20px 0}
.bar8>div:last-child,.attribution8 i{display:block;background:#ffffff12;height:8px;margin-top:8px;overflow:hidden}
.bar8 i,.attribution8 u{display:block;height:100%;transform-origin:left;background:linear-gradient(100deg,#ff591e,#ffb56f);animation:bar8 1.05s cubic-bezier(.25,.82,.21,1) backwards}
@keyframes bar8{from{transform:scaleX(0)}}
.hours8{display:flex;align-items:end;gap:1%;height:222px;margin-bottom:10px}
.hours8 i{flex:1;transform-origin:bottom;animation:hour8 2.6s ease-in-out infinite alternate}
@keyframes hour8{from{transform:scaleY(.92)}to{transform:scaleY(1)}}
.tour8 .attribution8 button{width:100%;display:grid;grid-template-columns:106px 1fr 33px;text-align:left;align-items:center;gap:20px;padding:20px 0;border-bottom:1px solid #ffffff20}
.attribution8 button[aria-pressed=true]{color:#ff984d}
.attribution8 i{margin:0;height:7px}
.attribution8 b{text-align:right}
.attribution8 u{opacity:.4;transition:opacity .55s}
.attribution8 button:is(:hover,[aria-pressed=true]) u{opacity:1}
.results8{gap:0;justify-content:space-between}
.results8 strong{font-size:36px}
.fade8{animation:r5-rise .62s cubic-bezier(.2,.82,.24,1) both}
@media(max-width:960px){
.tour8 .opening8,.tour8 .split8,.heading8{grid-template-columns:1fr;gap:36px}
.tour8 .opening8{padding:112px 0 66px;display:flex;flex-direction:column-reverse;text-align:center;gap:54px}
.tour8 .opening8 h1{font-size:clamp(46px,8vw,68px)!important}
.tour8 .opening8 h1+p{margin-inline:auto}
.device8{width:94%;max-width:570px;margin-right:3%;text-align:left}
.tour8 .glass8{padding:22px}
.device8:before{transform:translateZ(-15px) translate(6px,5px)}
.device8:after{transform:translateZ(-31px) translate(12px,10px)}
.metrics8{grid-template-columns:repeat(2,1fr)}
.metrics8 button{border-bottom:1px solid #ffffff13}
.metrics8 button strong{font-size:26px}
.tour8 .report8{min-height:0;gap:24px;padding:28px 0 0}
.heading8{gap:18px}
}
@media(max-width:600px){
.tour8 .glass8{padding:17px;border-radius:16px}
.tour8 .device8 .glass8{padding:15px}
.heroStats8{margin:16px 0 0;gap:11%}
.heroStats8 b{font-size:clamp(24px,7.4vw,34px)}
.tour8 small{font-size:12px}
.tour8 .row8 strong{font-size:15px}
.person8{font-size:13px;padding:11px 4px}
.tour8 .readout8{flex-direction:column;align-items:start;gap:5px}
.tour8 .strip8 button{font-size:clamp(11px,3.1vw,15px);padding:15px 0}
.tour8 .report8 .strip8 button{font-size:14px}
.tour8 .board8{margin-top:30px;padding:16px 12px}
.tour8 .strip8{margin:0 -6px}
.tour8 .report8 .strip8{margin:18px 0 0}
.tour8 .metrics8 button{padding:15px 8px}
.tour8 .demo8{display:block!important;margin:22px 0 0!important}
.task8 b{font-size:16px}.task8 small{font-size:11px}
.task8 button{font-size:13px;padding:11px 7px;min-width:82px}
.task8{gap:5px}
.tour8 select{font-size:14px;padding:10px 5px}
}
@media(prefers-reduced-motion:reduce){.tour8 *{animation:none!important;transition:none!important}}
`}</style>
        <GuidedDashboard />
      </main>
      <Footer />
    </>
  )
}
