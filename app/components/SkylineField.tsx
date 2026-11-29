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

// Dallas, built from geometry rather than rasterised from a photo.
// Reunion Tower on the left, downtown running right. Crisp edges are
// the whole point: a photo sampled into points comes out as mush, a
// built shape comes out as a silhouette you can read at a glance.
const GROUND = -0.58   // street level
const D      = 0.17    // half depth
const BALL   = { x: -1.13, y: 0.44, r: 0.165 }

// topR, where present, slopes the roof across the building. The very
// thin boxes are spires and masts.
type Box = { x: number; hw: number; top: number; topR?: number }
const BUILDINGS: Box[] = [
  { x: -1.13, hw: 0.030, top:  0.30 },                  // Reunion stem
  { x: -0.86, hw: 0.115, top:  0.02 },
  { x: -0.60, hw: 0.140, top:  0.33 },
  { x: -0.60, hw: 0.012, top:  0.46 },                  // spire
  { x: -0.31, hw: 0.095, top: -0.08 },
  { x: -0.04, hw: 0.165, top:  0.44 },                  // tallest
  { x: -0.10, hw: 0.010, top:  0.60 },                  // twin masts
  { x:  0.02, hw: 0.010, top:  0.60 },
  { x:  0.25, hw: 0.105, top:  0.10 },
  { x:  0.53, hw: 0.135, top:  0.14, topR: 0.34 },      // sloped crown
  { x:  0.80, hw: 0.090, top: -0.04 },
  { x:  1.06, hw: 0.140, top:  0.20 },
  { x:  1.31, hw: 0.080, top: -0.14 },
]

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

export default function SkylineField({ driveSelector = '[data-field-drive]' }: { driveSelector?: string }) {
  const hostRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const host = hostRef.current
    if (!host) return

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
    // A city has an up. It sways, it never tumbles.
    const baseRotX = small ? 0.05 : 0.04
    const baseRotY = small ? 0.00 : -0.14

    const group = new THREE.Group()
    group.rotation.set(baseRotX, baseRotY, 0)
    group.position.x = 0
    // Lift it into the clear band on phones. At this distance the mark
    // fills only about half the visible height, so there is room to raise
    // it well clear of the headline without cropping the top arm. 0.85
    // world units is roughly 120px on a 393x852 screen.
    // A skyline belongs on the horizon. Centred, it sat behind the copy
    // scrim on one side and the founder card on the other, so the only
    // part of it visible was the strip between them.
    group.position.y = small ? -0.42 : -0.85
    scene.add(group)

    // ---- seed the skyline ----------------------------------------------
    // Desktop gets a wider city. Spreading the centres further apart and
    // widening each building by rather less keeps the gaps from opening
    // up, and leaves Reunion Tower's ball a circle instead of stretching
    // it the way a group scale on x would.
    const SPREAD = small ? 1 : 1.75
    const HW_GAIN = 1 + (SPREAD - 1) * 0.55
    const BX = (x: number) => x * SPREAD
    const BW = (hw: number) => hw * HW_GAIN
    const topAt = (b: Box, px: number) => {
      if (b.topR === undefined) return b.top
      const f = (px - (BX(b.x) - BW(b.hw))) / (BW(b.hw) * 2)
      return b.top + (b.topR - b.top) * Math.min(1, Math.max(0, f))
    }

    // Area weighted, so a mast does not get as many points as a tower.
    const areas = BUILDINGS.map(b =>
      (BW(b.hw) * 2) * (((b.top + (b.topR ?? b.top)) / 2) - GROUND))
    const areaTotal = areas.reduce((a, c) => a + c, 0)
    const pickBox = (): Box => {
      let r = Math.random() * areaTotal
      for (let i = 0; i < BUILDINGS.length; i++) {
        if (r < areas[i]) return BUILDINGS[i]
        r -= areas[i]
      }
      return BUILDINGS[0]
    }

    const inPlane = (): [number, number] => {
      const b = pickBox()
      const x = BX(b.x) + (Math.random() * 2 - 1) * BW(b.hw)
      return [x, GROUND + Math.random() * (topAt(b, x) - GROUND)]
    }

    // The outline without the base: left wall, roofline, right wall. The
    // base sits on the ground line and drawing it would fence the city in.
    const onPerimeter = (): [number, number] => {
      const b = pickBox()
      const hl = topAt(b, BX(b.x) - BW(b.hw)) - GROUND
      const hr = topAt(b, BX(b.x) + BW(b.hw)) - GROUND
      const roof = Math.hypot(BW(b.hw) * 2, hr - hl)
      const per = hl + hr + roof
      let d = Math.random() * per
      if (d < hl) return [BX(b.x) - BW(b.hw), GROUND + d]
      d -= hl
      if (d < roof) {
        const f = d / roof
        const x = BX(b.x) - BW(b.hw) + f * BW(b.hw) * 2
        return [x, topAt(b, x)]
      }
      d -= roof
      return [BX(b.x) + BW(b.hw), GROUND + d]
    }

    const onBall = (): [number, number, number] => {
      const u = Math.random() * Math.PI * 2
      const v = Math.acos(2 * Math.random() - 1)
      const rr = BALL.r * (0.84 + Math.random() * 0.16)
      return [
        BX(BALL.x) + rr * Math.sin(v) * Math.cos(u),
        BALL.y + rr * Math.cos(v),
        rr * Math.sin(v) * Math.sin(u),
      ]
    }

    // Orange lives in patches, not as sprinkled noise.
    const PATCHES = 18
    const patch: [number, number, number][] = []
    for (let i = 0; i < PATCHES; i++) {
      const [x, y] = inPlane()
      patch.push([x, y, (Math.random() * 2 - 1) * D])
    }
    const PATCH_R2 = 0.285 * 0.285

    const home = new Float32Array(n * 3)
    const rebuild = new Float32Array(n * 3)
    const scatter = new Float32Array(n * 3)
    const keptA = new Float32Array(n)
    const seedA = new Float32Array(n)
    const sizeA = new Float32Array(n)

    // One sample of the city: faces carry the mass, the outline carries
    // the silhouette, the ball is Reunion Tower and gets its own share.
    const samplePlus = (): [number, number, number] => {
      const r = Math.random()
      if (r < 0.15) return onBall()
      let x: number, y: number, z: number
      if (r < 0.50) {
        ;[x, y] = inPlane()
        z = (Math.random() < 0.5 ? -1 : 1) * D + (Math.random() - 0.5) * 0.015
      } else if (r < 0.78) {
        ;[x, y] = onPerimeter()
        x += (Math.random() - 0.5) * 0.010
        y += (Math.random() - 0.5) * 0.010
        z = (Math.random() * 2 - 1) * D
      } else {
        ;[x, y] = inPlane()
        z = (Math.random() * 2 - 1) * D * 0.9
      }
      return [x, y, z]
    }

    // The rebuild runs on fewer points, so it spends more of them on the
    // outline or the skyline stops reading as buildings.
    const samplePlusEdge = (): [number, number, number] => {
      const r = Math.random()
      if (r < 0.13) return onBall()
      let x: number, y: number, z: number
      if (r < 0.70) {
        ;[x, y] = onPerimeter()
        x += (Math.random() - 0.5) * 0.020
        y += (Math.random() - 0.5) * 0.020
        z = (Math.random() * 2 - 1) * D
      } else {
        ;[x, y] = inPlane()
        z = (Math.random() < 0.5 ? -1 : 1) * D + (Math.random() - 0.5) * 0.012
      }
      return [x, y, z]
    }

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
        uBoost: { value: small ? 0.62 : 1.0 },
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
      // No continuous spin here. A skyline rotating past edge-on reads as
      // broken, so both widths get the same slow parallax sway instead.
      const spinY = Math.sin(t * 0.085) * (small ? 0.075 : 0.050)
      const tilt = small ? 0.030 : 0.022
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
  }, [driveSelector])

  return <div ref={hostRef} className="intent-field" aria-hidden="true" />
}
