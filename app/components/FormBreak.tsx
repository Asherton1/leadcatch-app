'use client'

import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'

/**
 * Interception.
 *
 * Dark shards fall continuously through the frame, which is everything
 * that starts a form and leaves. A thin orange blade of light cuts across
 * it. As you scroll the blade comes up to power and takes a share of what
 * is falling out of the fall: those shards ignite and come to rest in a
 * dense band riding on the light, while the rest keep going past it and
 * out of frame.
 *
 * It falls whether or not anyone scrolls, so the hero is alive on arrival
 * rather than being a still picture waiting to be driven.
 *
 * It publishes its smoothed scroll position as --field-p on the driving
 * element, which the page uses to dim it behind the copy on a phone and
 * to dissolve it at the end of the stage.
 */

const TOP = 2.6
const BOT = -2.9
const RANGE = TOP - BOT
const PLANE_Y = -0.3

export default function FormBreak({ driveSelector = '[data-field-drive]' }: { driveSelector?: string }) {
  const hostRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const host = hostRef.current
    if (!host) return

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const small = window.matchMedia('(max-width: 900px)').matches

    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
    } catch { return }

    const N = small ? 300 : 420
    const COL_X = small ? 0.8 : 1.05
    const COL_Z = 0.55
    const Z0 = small ? 5.4 : 4.9

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, small ? 1.25 : 1.6))
    // Transparent: painting #0a0a0a here leaves a visibly lighter rectangle
    // on the page, because tone mapping lifts it.
    renderer.setClearColor(0x000000, 0)
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.05

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100)
    camera.position.set(0, 0.1, Z0)
    camera.lookAt(0, -0.05, 0)

    const pmrem = new THREE.PMREMGenerator(renderer)
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04)
    scene.environment = envRT.texture

    // Slivers rather than cubes, so they read as pieces of something
    // rather than as pixels. The bevel gives each one an edge to catch.
    const geo = new RoundedBoxGeometry(0.085, 0.022, 0.055, 2, 0.008)

    const lostMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#16161b'),
      metalness: 0.82, roughness: 0.3, clearcoat: 0.35, clearcoatRoughness: 0.45,
      envMapIntensity: 0.75,
    })
    const keptMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#6b2a0d'),
      metalness: 0.55, roughness: 0.26, clearcoat: 0.4, clearcoatRoughness: 0.4,
      emissive: new THREE.Color('#ff6b35'), emissiveIntensity: 0.5,
      envMapIntensity: 0.6,
    })

    type Shard = {
      x: number; z: number; phase: number; speed: number
      spin: THREE.Vector3; tilt: number; slot: THREE.Vector3
      order: number; seed: number; kept: boolean; idx: number
    }

    const shards: Shard[] = []
    for (let i = 0; i < N; i++) {
      const a = Math.random() * Math.PI * 2
      const rr = Math.sqrt(Math.random())
      shards.push({
        x: (Math.random() * 2 - 1) * COL_X,
        z: (Math.random() * 2 - 1) * COL_Z,
        phase: Math.random(),
        speed: 0.34 + Math.random() * 0.3,
        spin: new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(1.5),
        tilt: Math.random() * Math.PI * 2,
        // Where a caught shard comes to rest: a flat disc riding the light.
        slot: new THREE.Vector3(
          Math.cos(a) * rr * (COL_X * 0.82),
          PLANE_Y + 0.035 + Math.random() * 0.17,
          Math.sin(a) * rr * (COL_Z * 0.9),
        ),
        order: 0,
        seed: Math.random(),
        kept: Math.random() < 0.3,
        idx: i,
      })
    }

    let ko = 0
    const keptCount = shards.filter(s => s.kept).length
    for (const s of shards) if (s.kept) s.order = (ko++) / Math.max(1, keptCount - 1)

    // Both meshes carry every shard. Each frame a shard is drawn by one and
    // collapsed to nothing in the other, so being caught is a state change
    // rather than a crossfade.
    const lostMesh = new THREE.InstancedMesh(geo, lostMat, shards.length)
    const keptMesh = new THREE.InstancedMesh(geo, keptMat, shards.length)
    lostMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    keptMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    scene.add(lostMesh, keptMesh)

    const blade = new THREE.Mesh(
      new THREE.PlaneGeometry(7.5, 0.012),
      new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff8a4c'), transparent: true, opacity: 0.9 }),
    )
    blade.position.set(0, PLANE_Y, 0)
    scene.add(blade)

    // A soft wash sitting on the blade so it reads as light rather than as
    // a drawn line, faded at both ends so it never meets a hard edge.
    const washMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uI: { value: 0.06 } },
      vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: `varying vec2 v; uniform float uI;
        void main(){
          float d = abs(v.y - 0.5) * 2.0;
          float a = pow(1.0 - d, 3.0) * uI;
          float e = smoothstep(0.0, 0.12, v.x) * smoothstep(0.0, 0.12, 1.0 - v.x);
          gl_FragColor = vec4(1.0, 0.42, 0.20, a * e);
        }`,
    })
    const washGeo = new THREE.PlaneGeometry(7.5, 0.46)
    const wash = new THREE.Mesh(washGeo, washMat)
    wash.position.set(0, PLANE_Y, -0.05)
    scene.add(wash)

    const key = new THREE.DirectionalLight('#ffffff', 2.2)
    key.position.set(3.2, 2.6, 4.2)
    scene.add(key)
    const fillLight = new THREE.DirectionalLight('#8d9199', 0.45)
    fillLight.position.set(-3, -1.6, 2.4)
    scene.add(fillLight)
    const sky = new THREE.HemisphereLight('#aeb2ba', '#17141a', 0.7)
    scene.add(sky)
    // Sits in the blade, so shards passing through are lit by it.
    const bladeLight = new THREE.PointLight('#ff6b35', 10, 2.6, 2)
    bladeLight.position.set(0, PLANE_Y, 0.35)
    scene.add(bladeLight)

    host.appendChild(renderer.domElement)
    Object.assign(renderer.domElement.style, { width: '100%', height: '100%', display: 'block' })

    const composer = new EffectComposer(renderer)
    composer.addPass(new RenderPass(scene, camera))
    const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.14, 0.3, 0.86)
    composer.addPass(bloom)
    composer.addPass(new OutputPass())

    const resize = () => {
      const cw = host.clientWidth, ch = host.clientHeight
      if (!cw || !ch) return
      renderer.setSize(cw, ch, false)
      composer.setSize(cw, ch)
      bloom.setSize(cw, ch)
      camera.aspect = cw / ch
      camera.updateProjectionMatrix()
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(host)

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
    const io = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting }, { threshold: 0 })
    io.observe(host)

    const clock = new THREE.Clock()
    const m = new THREE.Matrix4()
    const q = new THREE.Quaternion()
    const e = new THREE.Euler()
    const pos = new THREE.Vector3()
    const scl = new THREE.Vector3()
    const tmp = new THREE.Vector3()
    const EMPTY = new THREE.Matrix4().makeScale(0, 0, 0)
    let raf = 0
    let p = 0
    let published = -1
    let last = performance.now()

    const smooth = (x: number) => x * x * (3 - 2 * x)
    const clamp01 = (x: number) => Math.min(1, Math.max(0, x))
    const lerp = THREE.MathUtils.lerp

    const loop = () => {
      raf = requestAnimationFrame(loop)
      if (!visible) return

      const t = reduced ? 0 : clock.getElapsedTime()

      // Frame rate independent. A fixed step per frame meant the object
      // trailed the scroll by progressively more the further a device fell
      // below 60fps, which reads as the page fighting you.
      const now = performance.now()
      const dt = Math.min(0.1, (now - last) / 1000)
      last = now
      p += (progress - p) * (1 - Math.pow(0.03, dt))

      const rounded = Math.round(p * 100) / 100
      if (driver && rounded !== published) {
        driver.style.setProperty('--field-p', String(rounded))
        published = rounded
      }

      // How much of the band has filled, and how hard the blade is running.
      const fill = smooth(clamp01((p - 0.05) / 0.8))
      const power = smooth(clamp01((p - 0.02) / 0.55))

      for (const sh of shards) {
        // Continuous fall, wrapped.
        const yRaw = TOP - ((t * sh.speed + sh.phase * RANGE) % RANGE)

        // As the band fills past this shard's place in the queue it is
        // taken out of the fall and ignited. Short range, so it reads as a
        // catch rather than a fade.
        const capture = sh.kept ? smooth(clamp01((fill - sh.order) * 7)) : 0

        pos.set(sh.x, yRaw, sh.z)
        e.set(sh.spin.x * yRaw * 1.4, sh.tilt + sh.spin.y * yRaw, sh.spin.z * yRaw * 1.4)

        // Fades in at the top and out at the bottom so nothing pops.
        let f = Math.min(clamp01((TOP - yRaw) / 0.5), clamp01((yRaw - BOT) / 1.0))

        if (capture > 0) {
          const drift = t * 0.5 + sh.seed * 7
          pos.lerp(tmp.set(
            sh.slot.x + Math.sin(drift) * 0.012,
            sh.slot.y + Math.sin(drift * 0.8) * 0.008,
            sh.slot.z + Math.cos(drift) * 0.012,
          ), capture)
          e.set(
            lerp(e.x, 0.06 * Math.sin(drift), capture),
            lerp(e.y, sh.tilt + t * 0.08, capture),
            lerp(e.z, 0.06 * Math.cos(drift), capture),
          )
          f = lerp(f, 1 + fill * 0.14, capture)
        }

        q.setFromEuler(e)
        scl.set(f, f, f)
        m.compose(pos, q, scl)

        const lit = capture > 0.1
        keptMesh.setMatrixAt(sh.idx, lit ? m : EMPTY)
        lostMesh.setMatrixAt(sh.idx, lit ? EMPTY : m)
      }
      lostMesh.instanceMatrix.needsUpdate = true
      keptMesh.instanceMatrix.needsUpdate = true

      keptMat.emissiveIntensity = 0.3 + power * 0.5
      blade.material.opacity = 0.2 + power * 0.65
      washMat.uniforms.uI.value = 0.06 + power * 0.2
      bladeLight.intensity = 3 + power * 11
      bloom.strength = 0.12 + power * 0.16

      camera.position.z = Z0 - p * 0.7
      camera.position.y = 0.1 + p * 0.1
      camera.lookAt(0, -0.05 - p * 0.08, 0)

      composer.render()
    }
    loop()

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect(); io.disconnect()
      window.removeEventListener('scroll', readProgress)
      window.removeEventListener('resize', readProgress)
      driver?.style.removeProperty('--field-p')
      geo.dispose(); washGeo.dispose()
      blade.geometry.dispose()
      ;(blade.material as THREE.Material).dispose()
      washMat.dispose()
      lostMat.dispose(); keptMat.dispose()
      lostMesh.dispose(); keptMesh.dispose()
      bloom.dispose(); composer.dispose()
      envRT.texture.dispose(); pmrem.dispose(); renderer.dispose()
      if (renderer.domElement.parentNode === host) host.removeChild(renderer.domElement)
    }
  }, [driveSelector])

  return <div ref={hostRef} className="intent-field" aria-hidden="true" />
}
