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
 * A form coming apart, and the part of it we keep.
 *
 * A dense slab of polished tiles, held at an angle so it reads as an
 * object with thickness rather than a diagram pasted onto the page. About
 * a fifth of the tiles carry the orange. As you scroll the slab shatters:
 * most tiles tumble away and fade, which is the abandonment, and the
 * orange ones are gathered into a dense core, which is the recovery.
 *
 * It was briefly built as literal form rows, a title bar and labelled
 * fields and a submit. That reads as a skeleton loading state, which is
 * the one thing a hero must never look like, so it went back to a field.
 *
 * It also publishes its smoothed scroll position as --field-p on the
 * driving element, which is how the page hands the screen over from the
 * hero copy to the object on a phone.
 */

const COLS = 13
const ROWS = 18
const TILE = 0.112
const GAP = 0.03
const UNIT = TILE + GAP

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

    // Bloom costs real time per pixel, so this is capped harder than a
    // plain forward render would need.
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, small ? 1.25 : 1.6))
    // Transparent. Painting #0a0a0a here instead leaves a visibly lighter
    // rectangle on the page, because tone mapping lifts it.
    renderer.setClearColor(0x000000, 0)
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.05

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100)

    // The tilt widens the slab's projection, so a phone needs a little more
    // distance and a little less of it to keep the slab off the edges.
    const Z0 = small ? 6.0 : 5.7
    const ZT = small ? 1.9 : 1.8
    const YAW = small ? -0.30 : -0.42

    // One timing everywhere. The phone used to delay the arc so the hero
    // copy could clear the screen first; the copy stays now, so there is
    // nothing to wait for.
    const B0 = 0.06
    const BL = 0.52
    const R0 = 0.34
    const RL = 0.60

    camera.position.set(0, 0, Z0)

    const pmrem = new THREE.PMREMGenerator(renderer)
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04)
    scene.environment = envRT.texture

    // A bevel gives every edge a highlight to catch. Hard boxes read flat.
    const geo = new RoundedBoxGeometry(TILE, TILE, TILE * 0.46, 3, 0.0075)

    const lostMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#15151a'),
      metalness: 0.78, roughness: 0.28, clearcoat: 0.35, clearcoatRoughness: 0.42,
      envMapIntensity: 0.9,
    })
    const keptMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#2a1208'),
      metalness: 0.7, roughness: 0.26, clearcoat: 0.35, clearcoatRoughness: 0.42,
      emissive: new THREE.Color('#ff6b35'), emissiveIntensity: 0.38,
      envMapIntensity: 0.9,
    })

    type Tile = {
      home: THREE.Vector3
      dir: THREE.Vector3
      core: THREE.Vector3
      rest: THREE.Vector3
      spin: THREE.Vector3
      lift: number
      seed: number
      row: number
      kept: boolean
      idx: number
    }

    const tiles: Tile[] = []
    const w = COLS * UNIT
    const h = ROWS * UNIT

    for (let r = 0; r < ROWS; r++) {
      // Gutters, so the slab reads as a form rather than a solid wall.
      const gutter = r === 2 || r === 7 || r === 12
      for (let c = 0; c < COLS; c++) {
        if (gutter && c > 1 && c < COLS - 1 && Math.random() < 0.5) continue

        const x = (c + 0.5) * UNIT - w / 2
        const y = h / 2 - (r + 0.5) * UNIT

        // Uniform through the volume, so the core is a body rather than a
        // shell with a hole through it.
        const theta = Math.random() * Math.PI * 2
        const phi = Math.acos(2 * Math.random() - 1)
        const rad = 0.38 * Math.cbrt(Math.random())

        tiles.push({
          home: new THREE.Vector3(x, y, 0),
          core: new THREE.Vector3(
            rad * Math.sin(phi) * Math.cos(theta),
            rad * Math.sin(phi) * Math.sin(theta) * 1.3,
            rad * Math.cos(phi),
          ),
          dir: new THREE.Vector3(
            x * 1.6 + (Math.random() - 0.5),
            y * 1.4 + (Math.random() - 0.5),
            (Math.random() - 0.3) * 3.2,
          ).normalize(),
          // Without a resting angle of its own every tile caught the light
          // identically and the core read as one flat orange shape.
          rest: new THREE.Vector3((Math.random() - 0.5) * 1.15, (Math.random() - 0.5) * 1.15, (Math.random() - 0.5) * 1.15),
          spin: new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(3.4),
          // Depth across the resting slab. A perfectly flat plane of tiles
          // has no object in it, whatever the material does.
          lift: 0.12 + Math.random() * 0.5,
          seed: Math.random(),
          row: r,
          kept: Math.random() < 0.19,
          idx: 0,
        })
      }
    }

    const lost = tiles.filter(t => !t.kept)
    const kept = tiles.filter(t => t.kept)
    lost.forEach((t, i) => (t.idx = i))
    kept.forEach((t, i) => (t.idx = i))

    const lostMesh = new THREE.InstancedMesh(geo, lostMat, lost.length)
    const keptMesh = new THREE.InstancedMesh(geo, keptMat, kept.length)
    lostMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    keptMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)

    const tone = new THREE.Color()
    for (const tile of kept) {
      const mix = 0.55 + 0.6 * tile.seed
      keptMesh.setColorAt(tile.idx, tone.setRGB(mix, mix * 0.92, mix * 0.85))
    }
    if (keptMesh.instanceColor) keptMesh.instanceColor.needsUpdate = true
    for (const tile of lost) lostMesh.setColorAt(tile.idx, tone.setRGB(1, 1, 1))

    const group = new THREE.Group()
    group.add(lostMesh, keptMesh)
    scene.add(group)

    const key = new THREE.DirectionalLight('#ffffff', 2.9)
    key.position.set(3.2, 2.4, 4.6)
    scene.add(key)

    // Neutral. A blue fill and a blue sky were casting the lower half of
    // the slab cold, which read as a colour fault rather than as lighting.
    const fillLight = new THREE.DirectionalLight('#8d9199', 0.5)
    fillLight.position.set(-3, -2.4, 3)
    scene.add(fillLight)

    const sky = new THREE.HemisphereLight('#aeb2ba', '#17141a', 0.8)
    scene.add(sky)

    // Low and to the left, so the orange rakes across a corner instead of
    // pooling in the middle of the slab.
    const rim = new THREE.PointLight('#ff6b35', 30, 18, 2)
    rim.position.set(-2.9, -2.0, 1.9)
    scene.add(rim)

    host.appendChild(renderer.domElement)
    Object.assign(renderer.domElement.style, { width: '100%', height: '100%', display: 'block' })

    const composer = new EffectComposer(renderer)
    composer.addPass(new RenderPass(scene, camera))
    const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.06, 0.34, 0.9)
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

    const ptr = { tx: 0, ty: 0, x: 0, y: 0 }
    const onMove = (ev: PointerEvent) => {
      ptr.tx = (ev.clientX / window.innerWidth - 0.5) * 0.8
      ptr.ty = (ev.clientY / window.innerHeight - 0.5) * 0.5
    }
    if (!small) window.addEventListener('pointermove', onMove, { passive: true })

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
    let raf = 0
    let p = 0
    let published = -1
    let last = performance.now()

    const smooth = (x: number) => x * x * (3 - 2 * x)
    const clamp01 = (x: number) => Math.min(1, Math.max(0, x))

    const loop = () => {
      raf = requestAnimationFrame(loop)
      if (!visible) return

      const t = reduced ? 0 : clock.getElapsedTime()

      // Frame rate independent. A fixed step per frame meant the object
      // trailed the scroll by progressively more the further a device fell
      // below 60fps, which reads as the page fighting you. The constant is
      // chosen so this matches the old feel exactly at 60fps.
      const now = performance.now()
      const dt = Math.min(0.1, (now - last) / 1000)
      last = now
      p += (progress - p) * (1 - Math.pow(0.03, dt))

      const rounded = Math.round(p * 100) / 100
      if (driver && rounded !== published) {
        driver.style.setProperty('--field-p', String(rounded))
        published = rounded
      }

      // The two halves overlap. Cubic ease-out front loaded it badly: the
      // slab was most of the way gone before the gathering had begun.
      const breakUp = smooth(clamp01((p - B0) / BL))
      const recover = smooth(clamp01((p - R0) / RL))
      const intact = 1 - breakUp

      // A caret running down the slab while it is whole, so the resting
      // state is something being filled in rather than a still picture.
      const caret = (t * 2.6) % (ROWS + 4) - 2

      const write = (list: Tile[], mesh: THREE.InstancedMesh) => {
        for (const tile of list) {
          // One ripple travelling down the slab, rather than every tile
          // bobbing on its own.
          const wobble = Math.sin(t * 1.25 - tile.row * 0.38) * 0.013 * intact
          const near = Math.max(0, 1 - Math.abs(tile.row - caret) * 0.9) * intact
          const depth = wobble + near * 0.045 + tile.lift * TILE * intact

          if (tile.kept) {
            const fly = breakUp * (1 - recover)
            pos.copy(tile.home).addScaledVector(tile.dir, fly * (0.5 + tile.seed * 0.7))
            pos.lerp(tile.core, recover)
            pos.x += Math.sin(t * 0.9 + tile.seed * 6.0) * 0.03 * recover
            pos.y += Math.cos(t * 0.8 + tile.seed * 6.0) * 0.03 * recover
            pos.z += depth
            const g = 1 + recover * 0.95
            scl.set(g, g, g)
            e.set(
              tile.spin.x * fly * 2.2 + tile.rest.x * recover,
              tile.spin.y * fly * 2.2 + t * 0.25 * recover + tile.rest.y * recover,
              tile.spin.z * fly * 2.2 + tile.rest.z * recover,
            )
          } else {
            // Short throw. Further than this and the pieces stop reading as
            // one slab coming apart and start reading as confetti filling a
            // rectangle, which is what the live page was doing.
            pos.copy(tile.home).addScaledVector(tile.dir, breakUp * (0.45 + tile.seed * 0.95))
            pos.z += depth
            // A power curve holds them near full size while they travel and
            // collapses them at the end, reaching exactly zero so none are
            // left hanging around the edges as debris.
            const g = Math.max(0, 1 - Math.pow(breakUp, 1.9 + tile.seed * 1.0))
            scl.set(g, g, g)
            e.set(tile.spin.x * breakUp * 3.0, tile.spin.y * breakUp * 3.0, tile.spin.z * breakUp * 3.0)
            const glow = 1 + near * 0.5
            lostMesh.setColorAt(tile.idx, tone.setRGB(glow, glow, glow))
          }

          q.setFromEuler(e)
          m.compose(pos, q, scl)
          mesh.setMatrixAt(tile.idx, m)
        }
        mesh.instanceMatrix.needsUpdate = true
      }

      write(lost, lostMesh)
      write(kept, keptMesh)
      if (lostMesh.instanceColor) lostMesh.instanceColor.needsUpdate = true

      keptMat.emissiveIntensity = 0.38 + breakUp * 0.3 + recover * 0.42
      rim.intensity = 30 + recover * 46
      bloom.strength = 0.06 + recover * 0.3

      ptr.x += (ptr.tx - ptr.x) * 0.05
      ptr.y += (ptr.ty - ptr.y) * 0.05
      // Held off axis so the slab is seen as an object with thickness, not
      // a diagram laid flat against the page.
      group.rotation.y = YAW + ptr.x + p * 0.95 + (reduced ? 0 : Math.sin(t * 0.18) * 0.05)
      group.rotation.x = 0.13 + ptr.y * 0.7 + p * 0.16

      // Pulls back while the slab shatters so the whole cloud stays in
      // frame, then pushes in for the core. Moving in throughout, as it
      // used to, made the break overfill the column.
      camera.position.z = Z0 + breakUp * 1.0 - recover * (ZT + 1.0)

      composer.render()
    }
    loop()

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect(); io.disconnect()
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('scroll', readProgress)
      window.removeEventListener('resize', readProgress)
      driver?.style.removeProperty('--field-p')
      geo.dispose()
      lostMat.dispose(); keptMat.dispose()
      lostMesh.dispose(); keptMesh.dispose()
      bloom.dispose(); composer.dispose()
      envRT.texture.dispose(); pmrem.dispose(); renderer.dispose()
      if (renderer.domElement.parentNode === host) host.removeChild(renderer.domElement)
    }
  }, [driveSelector])

  return <div ref={hostRef} className="intent-field" aria-hidden="true" />
}
