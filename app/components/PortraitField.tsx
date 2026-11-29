'use client'

import { useEffect, useRef } from 'react'
import * as THREE from 'three'

/**
 * The ReCapture mark, built out of light.
 *
 * ~20,000 points are seeded onto an extruded version of the brand plus
 * (M12 4v16 M4 12h16): its two faces, its side walls, and its interior.
 * Roughly a fifth of them are orange, grouped into patches rather than
 * sprinkled, so the colour reads as deliberate from the very top of the
 * page instead of arriving at the end.
 *
 * Scroll runs the whole story and then lets the mark ride:
 *
 *   0.00 - 0.10   the mark, whole and still
 *   0.10 - 0.32   it comes apart, the grey scatters and dies
 *   0.28 - 0.52   the orange is pulled home and the mark reforms
 *   0.52 - 1.00   whole, lit, turning slowly with you to the bottom
 *
 * There is no timed loop. At rest the only motion is a sub-pixel drift on
 * four incommensurate frequencies, so nothing ever visibly repeats while
 * you sit on the hero.
 */

// The founder photo, rasterised into the particle field. Same system as
// the homepage mark, so the page keeps its texture, orange reclaim and
// scroll response, but the object is the person rather than a shape.
const HALF  = 1.42   // half-extent, matching the marks so the camera fit holds
const DEPTH = 0.17   // how far points sit off the picture plane
const GRID     = 300   // sampling resolution of the photo
const FADE     = 0.22  // how much of the bottom edge dissolves
const EDGE_MIX = 0.75  // share of points that go to edges rather than tone
const TONE_EXP = 1.6   // how hard the remaining tone weighting leans bright

const VERT = `
  attribute vec3  aHome;
  attribute vec3  aRebuild;   // where it lands when it is recovered
  attribute vec3  aScatter;
  attribute float aKept;
  attribute float aSeed;
  attribute float aSize;

  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uBreak;
  uniform float uReturn;
  uniform float uChurn;

  varying float vKept;
  varying float vAlpha;
  varying float vHeat;

  void main() {
    vKept = aKept;

    // The recovered points do not go back to where they sat. They are
    // redistributed across the entire mark, so the fifth that comes home
    // rebuilds the whole thing. That is the product, literally.
    vec3 p = mix(aHome, aRebuild, uReturn * aKept);

    // Idle churn. Phase comes from POSITION, not from a per-point random
    // seed: a random seed makes neighbours drift in unrelated directions,
    // which smears the faces and walls into a cloud and costs the crisp
    // silhouette. Phased by position, points within a small neighbourhood
    // move almost together, so the surface holds while regions churn
    // against each other. Wavelength is roughly a third of the mark.
    vec3 h = aHome;
    p.x += sin(uTime * 0.370 + h.y * 6.1 + h.z * 3.7) * 0.026 * uChurn;
    p.y += cos(uTime * 0.310 + h.x * 5.7 + h.z * 4.3) * 0.026 * uChurn;
    p.z += sin(uTime * 0.230 + h.x * 4.9 + h.y * 5.3) * 0.030 * uChurn;

    // A slower, longer swell underneath, so the churn never settles into a
    // recognisable pattern. No two of these frequencies share a period.
    p.x += sin(uTime * 0.131 + h.y * 1.9) * 0.016 * uChurn;
    p.y += cos(uTime * 0.097 + h.x * 1.7) * 0.016 * uChurn;

    // The grey is lost for good. The orange is only ever on loan.
    float fly = uBreak * (1.0 - uReturn * aKept);
    float far = mix(2.6, 0.9, aKept);
    p += aScatter * fly * far * (0.5 + aSeed * 1.3);

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;

    // Fewer points are drawing the same shape, so they carry more weight.
    float grow = 1.0 - uReturn * aKept * 0.30;
    gl_PointSize = aSize * uPixelRatio * grow * (58.0 / -mv.z);

    // Grey fades out as it scatters and never fully comes back.
    float greyFade = 1.0 - smoothstep(0.15, 0.95, uBreak) * (1.0 - aKept) * 0.82;
    vAlpha = greyFade;

    vHeat = aKept * (0.45 + uReturn * 0.55);
    vAlpha *= 1.0 + uReturn * aKept * 0.25;
  }
`

const FRAG = `
  precision mediump float;
  uniform float uBoost;
  varying float vKept;
  varying float vAlpha;
  varying float vHeat;

  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = dot(c, c);
    if (d > 0.25) discard;
    float soft = pow(1.0 - smoothstep(0.0, 0.25, d), 1.5);

    vec3 grey   = vec3(0.46, 0.47, 0.54);
    vec3 orange = vec3(1.0, 0.40, 0.17);
    vec3 hot    = vec3(1.0, 0.72, 0.42);

    vec3 col = mix(grey, orange, vHeat);
    col = mix(col, hot, vHeat * vHeat * 0.45);

    float a = soft * vAlpha * (0.195 + vHeat * 0.165) * uBoost;
    gl_FragColor = vec4(col, a);
  }
`

export default function PortraitField({ driveSelector = '[data-field-drive]' }: { driveSelector?: string }) {
  const hostRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const host = hostRef.current
    if (!host) return

    let disposed = false
    let teardown: (() => void) | undefined

    // Read the photo into weighted sample points. Brightness squared sets
    // how many particles a pixel earns, so the portrait reads as tone
    // rather than a flat silhouette, and the dark background drops out.
    const rasterise = (im: HTMLImageElement) => {
      const c = document.createElement('canvas')
      c.width = GRID; c.height = GRID
      const cx = c.getContext('2d', { willReadFrequently: true })
      if (!cx) return null
      const sc = Math.max(GRID / im.naturalWidth, GRID / im.naturalHeight)
      const w = im.naturalWidth * sc
      const h = im.naturalHeight * sc
      cx.drawImage(im, (GRID - w) / 2, (GRID - h) / 2, w, h)
      const d = cx.getImageData(0, 0, GRID, GRID).data

      const px = GRID * GRID
      const lum = new Float32Array(px)
      for (let i = 0; i < px; i++) {
        const j = i * 4
        lum[i] = (0.2126 * d[j] + 0.7152 * d[j + 1] + 0.0722 * d[j + 2]) / 255
      }

      // The photo is dark on dark, so its usable range sits in a narrow
      // band and everything samples out as one grey mass. Stretch between
      // the 2nd and 98th percentile before anything else looks at it.
      const sorted = Float32Array.from(lum).sort()
      const lo = sorted[Math.floor(px * 0.02)]
      const hi = sorted[Math.floor(px * 0.98)]
      const span = Math.max(1e-3, hi - lo)
      const tone = new Float32Array(px)
      for (let i = 0; i < px; i++) {
        tone[i] = Math.min(1, Math.max(0, (lum[i] - lo) / span))
      }

      // What makes a face recognisable is its edges, not its tone: the
      // glasses, the jaw, the hairline, the collar. Sobel finds them, and
      // most of the points are spent there.
      const at = (x: number, y: number) =>
        tone[Math.min(GRID - 1, Math.max(0, y)) * GRID + Math.min(GRID - 1, Math.max(0, x))]
      const edge = new Float32Array(px)
      let emax = 0
      for (let y = 0; y < GRID; y++) {
        for (let x = 0; x < GRID; x++) {
          const gx = -at(x - 1, y - 1) - 2 * at(x - 1, y) - at(x - 1, y + 1)
                     + at(x + 1, y - 1) + 2 * at(x + 1, y) + at(x + 1, y + 1)
          const gy = -at(x - 1, y - 1) - 2 * at(x, y - 1) - at(x + 1, y - 1)
                     + at(x - 1, y + 1) + 2 * at(x, y + 1) + at(x + 1, y + 1)
          const m = Math.hypot(gx, gy)
          edge[y * GRID + x] = m
          if (m > emax) emax = m
        }
      }
      if (emax > 0) for (let i = 0; i < px; i++) edge[i] /= emax

      const xs: number[] = []
      const ys: number[] = []
      const ws: number[] = []
      const ts: number[] = []
      for (let y = 0; y < GRID; y++) {
        for (let x = 0; x < GRID; x++) {
          const i = y * GRID + x
          if (d[i * 4 + 3] < 24) continue
          if (tone[i] < 0.06 && edge[i] < 0.06) continue

          const ny = 1 - (y / (GRID - 1)) * 2
          // The photo is a crop, so without this the shoulders end on a
          // hard straight line. Thin the bottom band out instead.
          if (ny < -1 + FADE * 2) {
            const t = (ny + 1) / (FADE * 2)
            if (Math.random() > t * t) continue
          }

          const wgt = Math.pow(tone[i], TONE_EXP) * (1 - EDGE_MIX) + edge[i] * EDGE_MIX
          if (wgt <= 0.002) continue

          xs.push((x / (GRID - 1)) * 2 - 1)
          ys.push(ny)
          ws.push(wgt)
          ts.push(tone[i])
        }
      }
      if (!xs.length) return null
      return { xs, ys, ws, ts }
    }

    const start = (px: { xs: number[]; ys: number[]; ws: number[]; ts: number[] }) => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const small = window.matchMedia('(max-width: 900px)').matches
    const n = small ? 11000 : 26000

    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
    } catch { return }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setClearColor(0x000000, 0)

    const scene = new THREE.Scene()
    const FOV = 40
    const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100)
    let baseZ = 5.4
    const fitZ = (aspect: number) => {
      // Half-extent we want visible, so the mark never touches an edge.
      // 1.36 puts the mark at about 107% of the visible half-width, so the
      // arm tips run just off frame. With the three-quarter turn above the
      // silhouette is no longer a symmetric plus, so that reads as the
      // object overflowing rather than as a cropped cross.
      const target = aspect < 1 ? 1.50 : 1.7667
      return target / (Math.tan((FOV * Math.PI) / 360) * Math.min(1, aspect))
    }

    // On a phone there is no cursor to turn it, so it gets a fixed
    // three-quarter view instead of sitting nearly face-on. Positive Y
    // sends the right-hand side away from the camera, which is what
    // reads as "turned to the right".
    // Tilted well over, so the ring reads as an ellipse with a hole the
    // copy can sit in rather than as a circle or an edge-on line.
    const baseRotX = small ? 1.02 : 0.92
    const baseRotY = small ? 0.22 : -0.18

    const group = new THREE.Group()
    group.rotation.set(baseRotX, baseRotY, 0)
    group.position.x = small ? 0 : 0.78
    // Lift it into the clear band on phones. At this distance the mark
    // fills only about half the visible height, so there is room to raise
    // it well clear of the headline without cropping the top arm. 0.85
    // world units is roughly 120px on a 393x852 screen.
    group.position.y = small ? 0.85 : 0
    scene.add(group)

    // ---- seed the portrait ---------------------------------------------
    const { xs, ys, ws, ts } = px
    // Pick through the cumulative weight; binary search keeps seeding
    // tens of thousands of points cheap.
    const cdf = new Float32Array(ws.length)
    let acc = 0
    for (let i = 0; i < ws.length; i++) { acc += ws[i]; cdf[i] = acc }
    const pick = () => {
      const r = Math.random() * acc
      let lo = 0, hi = cdf.length - 1
      while (lo < hi) { const m = (lo + hi) >> 1; if (cdf[m] < r) lo = m + 1; else hi = m }
      return lo
    }
    const JIT = 1 / GRID

    const onFace = (): [number, number, number] => {
      const i = pick()
      return [
        (xs[i] + (Math.random() - 0.5) * JIT * 2) * HALF,
        (ys[i] + (Math.random() - 0.5) * JIT * 2) * HALF,
        // Lit areas stand a little further forward, so the face has
        // relief rather than sitting on one flat plane.
        (Math.random() * 2 - 1) * DEPTH * (0.35 + ts[i] * 0.65),
      ]
    }

    // Orange lives in patches, not as sprinkled noise.
    const PATCHES = 18
    const patch: [number, number, number][] = []
    for (let i = 0; i < PATCHES; i++) patch.push(onFace())
    const PATCH_R2 = 0.285 * 0.285

    const home = new Float32Array(n * 3)
    const rebuild = new Float32Array(n * 3)
    const scatter = new Float32Array(n * 3)
    const keptA = new Float32Array(n)
    const seedA = new Float32Array(n)
    const sizeA = new Float32Array(n)

    // Resting state and rebuild draw the same portrait: a face has no
    // silhouette to bias onto the way the plus mark did.
    const samplePlus = onFace
    const samplePlusEdge = onFace

    for (let i = 0; i < n; i++) {
      const [x, y, z] = samplePlus()

      home[i * 3] = x; home[i * 3 + 1] = y; home[i * 3 + 2] = z

      const [rx, ry, rz] = samplePlusEdge()
      rebuild[i * 3] = rx; rebuild[i * 3 + 1] = ry; rebuild[i * 3 + 2] = rz

      const sx = x * 1.4 + (Math.random() - 0.5) * 1.5
      const sy = y * 1.4 + (Math.random() - 0.5) * 1.5
      const sz = (Math.random() - 0.5) * 2.2
      const sl = Math.hypot(sx, sy, sz) || 1
      scatter[i * 3] = sx / sl; scatter[i * 3 + 1] = sy / sl; scatter[i * 3 + 2] = sz / sl

      let kept = 0
      for (let k = 0; k < PATCHES; k++) {
        const dx = x - patch[k][0], dy = y - patch[k][1], dz = z - patch[k][2]
        if (dx * dx + dy * dy + dz * dz < PATCH_R2) { kept = 1; break }
      }
      keptA[i] = kept
      seedA[i] = Math.random()
      sizeA[i] = (kept ? 1.35 : 1.0) * (0.85 + Math.random() * 1.15)
    }

    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(home.slice(), 3))
    geo.setAttribute('aHome', new THREE.BufferAttribute(home, 3))
    geo.setAttribute('aRebuild', new THREE.BufferAttribute(rebuild, 3))
    geo.setAttribute('aScatter', new THREE.BufferAttribute(scatter, 3))
    geo.setAttribute('aKept', new THREE.BufferAttribute(keptA, 1))
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seedA, 1))
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizeA, 1))

    const mat = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
        // Phones render the mark larger and nearer than desktop, so the
        // same alpha reads far hotter there and washes over the headline.
        // Thinner tube, same point count: the additive blend blows out
        // unless the alpha comes down with it.
        uBoost: { value: small ? 0.46 : 0.70 },
        uChurn: { value: small ? 1.8 : 1.0 },
        uBreak: { value: 0 },
        uReturn: { value: 0 },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
    group.add(new THREE.Points(geo, mat))

    host.appendChild(renderer.domElement)
    Object.assign(renderer.domElement.style, { width: '100%', height: '100%', display: 'block' })

    const resize = () => {
      const w = host.clientWidth, h = host.clientHeight
      if (!w || !h) return
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      baseZ = fitZ(w / h)
      camera.updateProjectionMatrix()
    }
    resize()
    const ro = new ResizeObserver(resize); ro.observe(host)

    const ptr = { tx: 0, ty: 0, x: 0, y: 0 }
    const onMove = (e: PointerEvent) => {
      ptr.tx = (e.clientX / window.innerWidth - 0.5) * 0.5
      ptr.ty = (e.clientY / window.innerHeight - 0.5) * 0.32
    }
    if (!small && !reduced) window.addEventListener('pointermove', onMove, { passive: true })

    const driver = document.querySelector(driveSelector) as HTMLElement | null
    let progress = 0
    const readProgress = () => {
      if (!driver) return
      const r = driver.getBoundingClientRect()
      const total = r.height - window.innerHeight
      progress = total > 0 ? Math.min(1, Math.max(0, -r.top / total)) : 0
    }
    readProgress()
    window.addEventListener('scroll', readProgress, { passive: true })
    window.addEventListener('resize', readProgress)

    let visible = true
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting }, { threshold: 0 })
    io.observe(host)

    const t0 = performance.now()
    let raf = 0, p = 0
    const clamp01 = (x: number) => Math.min(1, Math.max(0, x))
    const ease = (x: number) => x * x * (3 - 2 * x)
    const smooth = (a: number, b: number, x: number) => ease(clamp01((x - a) / (b - a)))

    const loop = () => {
      raf = requestAnimationFrame(loop)
      if (!visible) return

      const t = (performance.now() - t0) / 1000
      p += (progress - p) * 0.075

      mat.uniforms.uTime.value = reduced ? t * 0.35 : t
      mat.uniforms.uBreak.value = smooth(0.10, 0.32, p)
      mat.uniforms.uReturn.value = smooth(0.28, 0.52, p)

      ptr.x += (ptr.tx - ptr.x) * 0.05
      ptr.y += (ptr.ty - ptr.y) * 0.05
      // A slow sway on top. Rigid, so it cannot smear anything.
      const idle = reduced ? 0 : 1
      // Most of the visible motion on desktop is cursor parallax. A phone has
      // no cursor and the pointer listener is disabled there, so without this
      // the mark only has its internal churn and reads as frozen. These
      // amplitudes are in the same range a moving cursor produces.
      // Phones get a slow full revolution rather than an oscillating sway.
      // A continuous spin reads as rotation, so the mark never looks
      // deformed even as it passes edge-on; an oscillation at a steep
      // angle just looks like a bent shape. 0.23 rad/s is one turn every
      // 27 seconds. Scroll still drives the break and recovery on top.
      // A ring is rotationally symmetric, so turning it about its own axis
      // would barely read. It tumbles about Y instead, which keeps the
      // ellipse changing. Slower than the mark's spin: this one is behind
      // body copy and must not pull the eye off the words.
      const spinY = small ? t * 0.14 : t * 0.10
      const tilt = small ? 0.07 : 0.045
      group.rotation.y = baseRotY + ptr.x + p * 1.15 + spinY * idle
      group.rotation.x = baseRotX + ptr.y * 0.7 - p * 0.14 + Math.cos(t * 0.113) * tilt * idle
      camera.position.z = baseZ - p * 0.45

      renderer.render(scene, camera)
    }
    loop()

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect(); io.disconnect()
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('scroll', readProgress)
      window.removeEventListener('resize', readProgress)
      geo.dispose(); mat.dispose(); renderer.dispose()
      if (renderer.domElement.parentNode === host) host.removeChild(renderer.domElement)
    }
    }

    // The portrait cannot be seeded until the photo has decoded, so the
    // whole build waits on it. If the image fails to load, nothing renders,
    // which is better than a field of noise where a face should be.
    const img = new window.Image()
    const go = () => {
      if (disposed) return
      const px = rasterise(img)
      if (px) teardown = start(px)
    }
    if (img.complete && img.naturalWidth) go()
    else img.onload = go
    img.src = '/founder.png'

    return () => {
      disposed = true
      if (teardown) teardown()
    }
  }, [driveSelector])

  return <div ref={hostRef} className="intent-field" aria-hidden="true" />
}
