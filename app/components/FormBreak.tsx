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
 * The object is a form. Each row is a run of cells that sit edge to edge
 * while it is whole, so a row reads as one continuous bar: a title, then
 * label and field pairs, then an orange submit. As you scroll it breaks,
 * and only then do the rows separate into tiles. Most tumble away and
 * fade, which is the abandonment. About a fifth ignite orange and are
 * gathered into a dense core, which is the recovery.
 *
 * It also publishes its own scroll progress as --field-p on the driving
 * element, which is how the page dims the hero copy on a phone.
 */

const COLS = 13
const TILE = 0.112
const GAP = 0.03
const UNIT = TILE + GAP

// Cells overlap slightly so the bevel between neighbours is swallowed and a
// row reads as one bar rather than a line of separate keys.
const FILL = (UNIT / TILE) * 1.16

// span is [firstCol, lastCol]; hy is row height as a fraction of a cell.
// null is an empty row. The last row is the submit and is always kept.
const ROWSPEC: ({ span: [number, number]; hy: number } | null)[] = [
  { span: [0, 6], hy: 1.0 },
  null,
  { span: [0, 3], hy: 0.42 },
  { span: [0, 12], hy: 1.0 },
  null,
  { span: [0, 4], hy: 0.42 },
  { span: [0, 12], hy: 1.0 },
  null,
  { span: [0, 3], hy: 0.42 },
  { span: [0, 12], hy: 1.0 },
  null,
  { span: [0, 5], hy: 0.42 },
  { span: [0, 12], hy: 1.0 },
  null,
  { span: [0, 3], hy: 0.42 },
  { span: [0, 7], hy: 1.0 },
  null,
  { span: [0, 4], hy: 1.0 },
]
const ROWS = ROWSPEC.length
const SUBMIT_ROW = ROWS - 1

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

    // Bloom costs real time per pixel, so the ratio is capped harder than it
    // would be for a plain forward render.
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, small ? 1.25 : 1.6))
    // Transparent, so the page's own background shows through. Painting
    // #0a0a0a here instead leaves a visibly lighter rectangle, because tone
    // mapping lifts it.
    renderer.setClearColor(0x000000, 0)
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.05

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100)
    const Z0 = small ? 5.3 : 5.7
    const ZT = small ? 1.5 : 1.8

    // On a phone the copy and the object share one column, so they take
    // turns: the first fifth of the scroll belongs to the copy fading out
    // against --field-p, and the arc only starts once it has gone. Running
    // the desktop timing there put tiles across half-faded text.
    const B0 = small ? 0.22 : 0.06
    const BL = small ? 0.42 : 0.52
    const R0 = small ? 0.46 : 0.34
    const RL = small ? 0.52 : 0.60
    camera.position.set(0, 0, Z0)

    const pmrem = new THREE.PMREMGenerator(renderer)
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04)
    scene.environment = envRT.texture

    // A bevel is what makes a polished object read as polished: it gives
    // every edge something to catch. Hard boxes read as flat squares.
    const geo = new RoundedBoxGeometry(TILE, TILE, TILE * 0.46, 3, 0.0075)

    // Near-mirror tiles reflected the environment's bright ceiling at the top
    // of the form and its dark floor at the bottom, so the title blew out and
    // the lower fields went black. These are lit by the three lights below
    // far more than by the environment.
    const lostMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#15151a'),
      metalness: 0.32, roughness: 0.38, clearcoat: 0.45, clearcoatRoughness: 0.5,
      envMapIntensity: 0.26,
    })
    const keptMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#2a1208'),
      metalness: 0.36, roughness: 0.34, clearcoat: 0.28, clearcoatRoughness: 0.55,
      emissive: new THREE.Color('#ff6b35'), emissiveIntensity: 0,
      envMapIntensity: 0.3,
    })
    const subMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#7a2d0e'),
      metalness: 0.36, roughness: 0.34, clearcoat: 0.28, clearcoatRoughness: 0.55,
      emissive: new THREE.Color('#ff6b35'), emissiveIntensity: 0.55,
      envMapIntensity: 0.3,
    })

    type Tile = {
      home: THREE.Vector3
      dir: THREE.Vector3
      core: THREE.Vector3
      rest: THREE.Vector3
      spin: THREE.Vector3
      seed: number
      hy: number
      row: number
      kept: boolean
      idx: number
    }

    const tiles: Tile[] = []
    const h = ROWS * UNIT

    for (let r = 0; r < ROWS; r++) {
      const spec = ROWSPEC[r]
      if (!spec) continue
      for (let c = spec.span[0]; c <= spec.span[1]; c++) {
        const x = (c + 0.5) * UNIT - (COLS * UNIT) / 2
        const y = h / 2 - (r + 0.5) * UNIT

        // Where a kept tile ends up. Uniform through the volume, so the core
        // is a body rather than a shell with a hole through it.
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
          seed: Math.random(),
          hy: spec.hy,
          row: r,
          kept: r === SUBMIT_ROW ? true : Math.random() < 0.18,
          idx: 0,
        })
      }
    }

    const lost = tiles.filter(t => !t.kept)
    const subs = tiles.filter(t => t.kept && t.row === SUBMIT_ROW)
    const plain = tiles.filter(t => t.kept && t.row !== SUBMIT_ROW)
    lost.forEach((t, i) => (t.idx = i))
    subs.forEach((t, i) => (t.idx = i))
    plain.forEach((t, i) => (t.idx = i))

    const lostMesh = new THREE.InstancedMesh(geo, lostMat, lost.length)
    const keptMesh = new THREE.InstancedMesh(geo, keptMat, plain.length)
    const subMesh = new THREE.InstancedMesh(geo, subMat, subs.length)
    for (const mesh of [lostMesh, keptMesh, subMesh]) mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)

    const tone = new THREE.Color()
    for (const tile of plain) {
      // Held close to the material's own colour so these read as part of the
      // form until they ignite. Brightening them made them look like stains
      // across the field bars.
      const mix = 0.55 + 0.6 * tile.seed
      keptMesh.setColorAt(tile.idx, tone.setRGB(mix, mix * 0.92, mix * 0.85))
    }
    if (keptMesh.instanceColor) keptMesh.instanceColor.needsUpdate = true
    for (const tile of lost) lostMesh.setColorAt(tile.idx, tone.setRGB(1, 1, 1))

    const group = new THREE.Group()
    group.add(lostMesh, keptMesh, subMesh)
    scene.add(group)

    // Off axis, so the specular highlight does not peak at the top of the
    // frame and leave the lower half of the form in the dark.
    const key = new THREE.DirectionalLight('#ffffff', 2.0)
    key.position.set(3.4, 1.1, 4.0)
    scene.add(key)

    const fillLight = new THREE.DirectionalLight('#9fb4d0', 0.95)
    fillLight.position.set(-3, -2.4, 3)
    scene.add(fillLight)

    const sky = new THREE.HemisphereLight('#cfd8e6', '#241a1e', 0.85)
    scene.add(sky)

    // Far enough out that a tile drifting past it does not blow to white.
    const rim = new THREE.PointLight('#ff6b35', 34, 26, 2)
    rim.position.set(-3.2, 1.1, 4.2)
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
    const onMove = (e: PointerEvent) => {
      ptr.tx = (e.clientX / window.innerWidth - 0.5) * 0.8
      ptr.ty = (e.clientY / window.innerHeight - 0.5) * 0.5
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
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting }, { threshold: 0 })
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

    const smooth = (x: number) => x * x * (3 - 2 * x)
    const clamp01 = (x: number) => Math.min(1, Math.max(0, x))
    const lerp = THREE.MathUtils.lerp

    const loop = () => {
      raf = requestAnimationFrame(loop)
      if (!visible) return

      const t = reduced ? 0 : clock.getElapsedTime()
      p += (progress - p) * 0.06

      // Published for CSS. On a phone the hero copy dims against this as you
      // scroll, which is what lets the object take the whole screen.
      const rounded = Math.round(p * 100) / 100
      if (driver && rounded !== published) {
        driver.style.setProperty('--field-p', String(rounded))
        published = rounded
      }

      // The two halves overlap. Cubic ease-out front loaded it badly: the
      // form was most of the way gone before the gathering had begun, and
      // the last stretch of travel barely moved.
      const breakUp = smooth(clamp01((p - B0) / BL))
      const recover = smooth(clamp01((p - R0) / RL))
      const intact = 1 - breakUp

      // A caret running down the fields while the form is whole, so the
      // resting state is a form being filled in rather than a still picture.
      const caret = (t * 2.6) % (ROWS + 4) - 2

      const write = (list: Tile[], mesh: THREE.InstancedMesh) => {
        for (const tile of list) {
          // One ripple travelling down the form, rather than every tile
          // bobbing on its own.
          const wobble = Math.sin(t * 1.25 - tile.row * 0.38) * 0.013 * intact
          const near = Math.max(0, 1 - Math.abs(tile.row - caret) * 0.9) * intact

          if (tile.kept) {
            const fly = breakUp * (1 - recover)
            pos.copy(tile.home).addScaledVector(tile.dir, fly * (1.15 + tile.seed * 1.05))
            pos.lerp(tile.core, recover)
            pos.x += Math.sin(t * 0.9 + tile.seed * 6.0) * 0.03 * recover
            pos.y += Math.cos(t * 0.8 + tile.seed * 6.0) * 0.03 * recover
            pos.z += wobble + near * 0.045
            const g = 1 + recover * 0.95
            scl.set(lerp(FILL, 1, breakUp) * g, lerp(tile.hy, 1, breakUp) * g, g)
            e.set(
              tile.spin.x * fly * 2.2 + tile.rest.x * recover,
              tile.spin.y * fly * 2.2 + t * 0.25 * recover + tile.rest.y * recover,
              tile.spin.z * fly * 2.2 + tile.rest.z * recover,
            )
          } else {
            // Short throw: at the old distance the form did not shatter in
            // view, the pieces simply left the frame.
            pos.copy(tile.home).addScaledVector(tile.dir, breakUp * (1.0 + tile.seed * 1.7))
            pos.z += wobble + near * 0.045
            // A power curve holds them near full size while they travel and
            // collapses them at the end, reaching exactly zero so none are
            // left hanging around the edges as debris.
            const g = Math.max(0, 1 - Math.pow(breakUp, 2.4 + tile.seed * 1.1))
            scl.set(lerp(FILL, 1, breakUp) * g, lerp(tile.hy, 1, breakUp) * g, g)
            e.set(tile.spin.x * breakUp * 3.0, tile.spin.y * breakUp * 3.0, tile.spin.z * breakUp * 3.0)
            const lift = 1 + near * 0.5
            lostMesh.setColorAt(tile.idx, tone.setRGB(lift, lift, lift))
          }

          q.setFromEuler(e)
          m.compose(pos, q, scl)
          mesh.setMatrixAt(tile.idx, m)
        }
        mesh.instanceMatrix.needsUpdate = true
      }

      write(lost, lostMesh)
      write(plain, keptMesh)
      write(subs, subMesh)
      if (lostMesh.instanceColor) lostMesh.instanceColor.needsUpdate = true

      // Dark while the form is whole; ignites as it comes apart. Held below
      // the point where it floods the material and goes pale.
      keptMat.emissiveIntensity = breakUp * 0.6 + recover * 0.55
      subMat.emissiveIntensity = 0.55 + breakUp * 0.3 + recover * 0.35
      rim.intensity = 34 + recover * 46
      bloom.strength = 0.06 + recover * 0.3

      ptr.x += (ptr.tx - ptr.x) * 0.05
      ptr.y += (ptr.ty - ptr.y) * 0.05
      group.rotation.y = ptr.x + p * 0.85 + (reduced ? 0 : Math.sin(t * 0.18) * 0.06)
      group.rotation.x = ptr.y * 0.7 + p * 0.18

      camera.position.z = Z0 - p * ZT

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
      lostMat.dispose(); keptMat.dispose(); subMat.dispose()
      lostMesh.dispose(); keptMesh.dispose(); subMesh.dispose()
      bloom.dispose(); composer.dispose()
      envRT.texture.dispose(); pmrem.dispose(); renderer.dispose()
      if (renderer.domElement.parentNode === host) host.removeChild(renderer.domElement)
    }
  }, [driveSelector])

  return <div ref={hostRef} className="intent-field" aria-hidden="true" />
}
