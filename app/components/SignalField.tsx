'use client'

import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import './signal-field.css'

/**
 * Noise resolving into signal, and then flowing.
 *
 * The page's argument in one image: an account's data starts as a
 * cloud with no shape, and when the measurement is fixed the same
 * points fall into a curve that was always there.
 *
 * The first version resolved once and then went nearly still, which
 * made it a diagram. Now the curve is computed in the shader from a
 * parameter that advances with time, so every point travels along the
 * trace for as long as the page is open, at its own speed, with the
 * band undulating under it. Unresolved points churn rather than
 * jitter. The result reads as current moving through a line rather
 * than dots parked on one.
 */

const SPAN = 7.4

const VERT = /* glsl */`
  uniform float uTime;
  uniform float uProgress;
  uniform float uSize;
  uniform float uBoost;
  uniform float uFlow;
  uniform vec2  uPointer;

  attribute float aT;      // where along the trace this point rides
  attribute float aOff;    // how far off the centre of the band
  attribute float aSeed;
  attribute float aDelay;
  attribute vec3  aNoise;  // its place in the unmeasured cloud

  varying float vResolved;
  varying float vBand;
  varying float vSeed;
  varying float vFade;
  varying float vBoost;

  const float SPAN = ${SPAN.toFixed(2)};

  // cheap flow field: layered sines, no texture, no gradients to fetch
  vec3 swirl(vec3 p, float t) {
    return vec3(
      sin(p.y * 0.8 + t * 0.55) + sin(p.z * 0.6 - t * 0.37),
      sin(p.z * 0.7 + t * 0.44) + sin(p.x * 0.5 - t * 0.31),
      sin(p.x * 0.6 + t * 0.39) + sin(p.y * 0.9 - t * 0.47)
    );
  }

  void main() {
    float r = smoothstep(aDelay, aDelay + 0.38, uProgress);
    vResolved = r;
    vSeed = aSeed;
    vBand = min(1.0, abs(aOff) / 0.42);
    vBoost = uBoost;

    // --- the measured state: ride the curve, never stop ---
    float speed = uFlow * (0.55 + aSeed * 0.9);
    float t = fract(aT + uTime * speed);

    float x = (t - 0.5) * SPAN;
    float s = t * t * t * (t * (t * 6.0 - 15.0) + 10.0);   // smootherstep
    float y = -2.15 + s * 3.35 + aOff;
    float z = aOff * 1.7;

    // the band breathes like a ribbon in water
    y += sin(t * 5.5 + uTime * 0.7 + aSeed * 6.283) * 0.085;
    z += cos(t * 4.2 + uTime * 0.52 + aSeed * 3.14) * 0.22;

    vec3 curve = vec3(x, y, z);

    // fade at the wrap so nothing pops in or out at the ends
    vFade = smoothstep(0.0, 0.07, t) * (1.0 - smoothstep(0.90, 1.0, t));

    // --- the unmeasured state: a cloud that churns ---
    vec3 cloud = aNoise + swirl(aNoise * 0.6, uTime) * 0.34;

    vec3 pos = mix(cloud, curve, r);

    // the field leans toward the cursor, which gives it depth
    pos.x += uPointer.x * (0.05 + pos.z * 0.08);
    pos.y += uPointer.y * (0.04 + pos.z * 0.06);

    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mv;

    float sz = mix(2.5, 1.3, r) * uSize * (1.0 + aSeed * 0.5);
    gl_PointSize = sz * (9.0 / -mv.z);
  }
`

const FRAG = /* glsl */`
  precision highp float;

  varying float vResolved;
  varying float vBand;
  varying float vSeed;
  varying float vFade;
  varying float vBoost;

  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c);
    if (d > 0.5) discard;

    float edge = mix(0.5, 0.34, vResolved);
    float a = smoothstep(0.5, edge * 0.1, d);

    vec3 ember  = vec3(0.49, 0.13, 0.03);
    vec3 orange = vec3(1.00, 0.42, 0.21);
    vec3 gold   = vec3(1.00, 0.78, 0.55);

    vec3 col = mix(ember, orange, vResolved);
    col = mix(col, gold, vResolved * pow(1.0 - vBand, 2.2) * 0.62);

    float bright = mix(0.42, 1.70, vResolved) * (0.62 + vSeed * 0.38) * vBoost;
    float fade = mix(1.0, vFade, vResolved);

    gl_FragColor = vec4(col * bright, a * mix(0.45, 1.0, vResolved) * fade);
  }
`

export default function SignalField() {
  const hostRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const host = hostRef.current
    if (!host) return

    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    const small = innerWidth < 860
    const COUNT = small ? 14000 : 18000

    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, powerPreference: 'high-performance' })
    } catch {
      return // no webgl: the gradient and grain behind this carry it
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
    // on a phone there is no left and right, so the field drops low
    camera.position.y = small ? 0.95 : 0

    const aT = new Float32Array(COUNT)
    const aOff = new Float32Array(COUNT)
    const aSeed = new Float32Array(COUNT)
    const aDelay = new Float32Array(COUNT)
    const aNoise = new Float32Array(COUNT * 3)

    const rnd = () => Math.random()
    const gauss = () => {
      const u = Math.max(1e-6, rnd())
      return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rnd())
    }

    for (let i = 0; i < COUNT; i++) {
      const t = i / (COUNT - 1)
      aT[i] = rnd()                      // spread around the loop
      aOff[i] = gauss() * 0.17           // dense core, soft edge
      aSeed[i] = rnd()
      aDelay[i] = t * 0.5 + rnd() * 0.22 // resolves left to right
      aNoise[i * 3] = (rnd() - 0.5) * SPAN * 1.12
      aNoise[i * 3 + 1] = (rnd() - 0.5) * 4.6
      aNoise[i * 3 + 2] = (rnd() - 0.5) * 5.0
    }

    const geo = new THREE.BufferGeometry()
    // three needs a position attribute for its bounds; the shader
    // never reads it, every point is placed from the ones below
    geo.setAttribute('position', new THREE.BufferAttribute(aNoise.slice(), 3))
    geo.setAttribute('aNoise', new THREE.BufferAttribute(aNoise, 3))
    geo.setAttribute('aT', new THREE.BufferAttribute(aT, 1))
    geo.setAttribute('aOff', new THREE.BufferAttribute(aOff, 1))
    geo.setAttribute('aSeed', new THREE.BufferAttribute(aSeed, 1))
    geo.setAttribute('aDelay', new THREE.BufferAttribute(aDelay, 1))
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 12)

    const uniforms = {
      uTime: { value: 0 },
      uProgress: { value: reduced ? 1 : 0 },
      uSize: { value: small ? 2.05 : 1.0 },
      uBoost: { value: small ? 1.35 : 1.0 },
      uFlow: { value: reduced ? 0 : 0.045 },   // one traverse ~22s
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
