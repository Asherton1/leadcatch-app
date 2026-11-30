'use client'

import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import './signal-field.css'

/**
 * Noise resolving into signal.
 *
 * The page's argument in one image: an account's data starts as a
 * cloud with no shape, and when the measurement is fixed the same
 * points fall into a curve that was always there. Nothing decorative
 * is happening. The scatter is the account before, the curve is the
 * account after, and the resolve runs left to right the way a teardown
 * works through one.
 *
 * Points carry both positions and a per-point delay, so the curve
 * assembles in a cascade rather than snapping. After it lands
 * everything keeps breathing, because a live account is never still.
 */

const VERT = /* glsl */`
  uniform float uTime;
  uniform float uProgress;
  uniform float uSize;
  uniform vec2  uPointer;

  attribute vec3  aNoise;
  attribute vec3  aCurve;
  attribute float aDelay;
  attribute float aSeed;
  attribute float aBand;

  varying float vResolved;
  varying float vBand;
  varying float vSeed;

  void main() {
    // each point resolves on its own schedule, left to right
    float r = smoothstep(aDelay, aDelay + 0.38, uProgress);
    vResolved = r;
    vBand = aBand;
    vSeed = aSeed;

    vec3 pos = mix(aNoise, aCurve, r);

    // drift: wide and restless while unresolved, a small breath after
    float amp = mix(0.085, 0.012, r);
    pos.x += sin(uTime * 0.42 + aSeed * 6.283) * amp;
    pos.y += cos(uTime * 0.37 + aSeed * 4.712) * amp;
    pos.z += sin(uTime * 0.29 + aSeed * 9.424) * amp * 1.6;

    // the field leans toward the cursor, which gives it depth
    pos.x += uPointer.x * (0.05 + pos.z * 0.08);
    pos.y += uPointer.y * (0.04 + pos.z * 0.06);

    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mv;

    // resolved points tighten; unresolved ones stay soft and bokeh-ish
    float s = mix(2.5, 1.25, r) * uSize * (1.0 + aSeed * 0.5);
    gl_PointSize = s * (9.0 / -mv.z);
  }
`

const FRAG = /* glsl */`
  precision highp float;

  varying float vResolved;
  varying float vBand;
  varying float vSeed;

  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c);
    if (d > 0.5) discard;

    // soft round falloff, tighter once resolved
    float edge = mix(0.5, 0.34, vResolved);
    float a = smoothstep(0.5, edge * 0.1, d);

    // ember while scattered, gold along the trace once it lands
    vec3 ember = vec3(0.49, 0.13, 0.03);
    vec3 orange = vec3(1.0, 0.42, 0.21);
    vec3 gold = vec3(1.0, 0.78, 0.55);

    vec3 col = mix(ember, orange, vResolved);
    // the closer a point sits to the centre of the trace, the hotter
    col = mix(col, gold, vResolved * pow(1.0 - vBand, 2.2) * 0.62);

    float bright = mix(0.42, 1.70, vResolved) * (0.62 + vSeed * 0.38);
    gl_FragColor = vec4(col * bright, a * mix(0.45, 1.0, vResolved));
  }
`

export default function SignalField() {
  const hostRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const host = hostRef.current
    if (!host) return

    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    const small = innerWidth < 860
    const COUNT = small ? 7000 : 17000

    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, powerPreference: 'high-performance' })
    } catch {
      return // no webgl: the CSS gradient behind this is the fallback
    }

    renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
    renderer.setSize(host.clientWidth, host.clientHeight)
    renderer.setClearColor(0x000000, 0)
    host.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(50, host.clientWidth / host.clientHeight, 0.1, 100)
    camera.position.z = 7.2
    // the type owns the left of the frame, the field the right
    camera.position.x = small ? -0.1 : -1.85
    // On a phone there is no left and right to split, so the field
    // drops into the lower third and the words keep the top.
    camera.position.y = small ? 1.45 : 0

    const noise = new Float32Array(COUNT * 3)
    const curve = new Float32Array(COUNT * 3)
    const delay = new Float32Array(COUNT)
    const seed = new Float32Array(COUNT)
    const band = new Float32Array(COUNT)

    const SPAN_X = 7.4
    const rnd = () => Math.random()
    // box-muller, so the trace has a dense core and a soft edge
    const gauss = () => {
      const u = Math.max(1e-6, rnd())
      return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rnd())
    }

    for (let i = 0; i < COUNT; i++) {
      const t = i / (COUNT - 1)
      const x = (t - 0.5) * SPAN_X

      // unmeasured: a cloud with no shape
      noise[i * 3] = (rnd() - 0.5) * SPAN_X * 1.12
      noise[i * 3 + 1] = (rnd() - 0.5) * 4.6
      noise[i * 3 + 2] = (rnd() - 0.5) * 5.0

      // measured: the curve the points were always describing
      // smootherstep: flat at the ends, steep through the middle, so the
      // tail stays below the paragraph and the climb happens in clear air
      const s = t * t * t * (t * (t * 6 - 15) + 10)
      const spread = gauss() * 0.17
      curve[i * 3] = x + gauss() * 0.05
      curve[i * 3 + 1] = -2.15 + s * 3.35 + spread
      curve[i * 3 + 2] = gauss() * 0.3

      band[i] = Math.min(1, Math.abs(spread) / 0.42)
      delay[i] = t * 0.5 + rnd() * 0.22     // resolves left to right
      seed[i] = rnd()
    }

    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(noise.slice(), 3))
    geo.setAttribute('aNoise', new THREE.BufferAttribute(noise, 3))
    geo.setAttribute('aCurve', new THREE.BufferAttribute(curve, 3))
    geo.setAttribute('aDelay', new THREE.BufferAttribute(delay, 1))
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1))
    geo.setAttribute('aBand', new THREE.BufferAttribute(band, 1))

    const uniforms = {
      uTime: { value: 0 },
      uProgress: { value: reduced ? 1 : 0 },
      uSize: { value: small ? 1.5 : 1.0 },
      uPointer: { value: new THREE.Vector2(0, 0) },
    }

    const mat = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })

    scene.add(new THREE.Points(geo, mat))

    const pointer = new THREE.Vector2(0, 0)
    const onMove = (e: PointerEvent) => {
      pointer.set((e.clientX / innerWidth) * 2 - 1, -((e.clientY / innerHeight) * 2 - 1))
    }
    if (!small) addEventListener('pointermove', onMove, { passive: true })

    const onResize = () => {
      if (!host.clientHeight) return
      camera.aspect = host.clientWidth / host.clientHeight
      camera.updateProjectionMatrix()
      renderer.setSize(host.clientWidth, host.clientHeight)
    }
    addEventListener('resize', onResize)

    // Hold on the mess before resolving it. The before has to register.
    const HOLD = 900
    const RUN = 3400
    let t0 = 0
    let raf = 0
    let running = true

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick)
      if (!t0) t0 = now
      const el = now - t0
      uniforms.uTime.value = el / 1000

      if (!reduced) {
        const k = Math.min(1, Math.max(0, (el - HOLD) / RUN))
        uniforms.uProgress.value = 1 - Math.pow(1 - k, 3)
      }

      uniforms.uPointer.value.lerp(pointer, 0.05)
      renderer.render(scene, camera)
    }
    raf = requestAnimationFrame(tick)

    // stop drawing when the hero is off screen
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !running) { running = true; raf = requestAnimationFrame(tick) }
      else if (!e.isIntersecting && running) { running = false; cancelAnimationFrame(raf) }
    }, { threshold: 0 })
    io.observe(host)

    return () => {
      cancelAnimationFrame(raf)
      io.disconnect()
      removeEventListener('resize', onResize)
      removeEventListener('pointermove', onMove)
      geo.dispose()
      mat.dispose()
      renderer.dispose()
      if (renderer.domElement.parentNode === host) host.removeChild(renderer.domElement)
    }
  }, [])

  return <div className="sf" ref={hostRef} aria-hidden="true" />
}
