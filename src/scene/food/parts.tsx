import { useMemo } from 'react'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three-stdlib'
import type { Dish, Protein, Side } from '../../data/dishes'
import type { V3 } from '../choreography'
import { Greens, Scatter, Tumbler, disc, mixHex, scatter, type Placement } from '../dishParts'
import { EggHalf, Olive, TomatoHalf, fbm, geo, lumps, onionMaterial, riceDomeGeometry } from '../PeruvianDishes'
import { cached, matte, poolGeometry, sauceMaterial, seeded, shared, type Quality } from '../resources'

/* ──────────────────────────────────────────────────────────────────────────
 *  Piezas de cocina peruana para componer la carta de Hong Kong en 3D:
 *  arroz, papas, yuca, camote, choclo, sarza, huevo, plátano, limón,
 *  camarones, calamar, pulpo, frituras, filetes, bisteck, tallarines…
 *  Todo procedural y cacheado (geometrías y materiales compartidos).
 * ────────────────────────────────────────────────────────────────────────── */

const vcolor = (key: string, rough = 0.62, clearcoat = 0.25) =>
  cached(
    `mat:hk:vc:${key}`,
    () => new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: rough, clearcoat, clearcoatRoughness: 0.3 }),
  )

/** Material con color base + variación por vértice (las sombras de las frituras). */
export const friedMaterial = (hex: string) =>
  cached(
    `mat:hk:fried:${hex}`,
    () =>
      new THREE.MeshPhysicalMaterial({
        color: hex,
        vertexColors: true,
        roughness: 0.55,
        clearcoat: 0.45,
        clearcoatRoughness: 0.35,
        sheen: 0.3,
        sheenColor: new THREE.Color('#fff0d0'),
      }),
  )

/* ───────────────────────────── Geometrías ───────────────────────────── */

/** Trozo frito irregular con grietas oscuras (color por vértice en gris que tiñe el material). */
export const friedChunkGeometry = (k: number) =>
  cached(`geo:hk:fchunk:${k}`, () => {
    const g = new THREE.IcosahedronGeometry(1, 4)
    const pos = g.attributes.position
    const col: number[] = []
    const v = new THREE.Vector3()
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).normalize()
      const big = fbm(v.x * 1.6 + k * 3.1, v.y * 1.6, v.z * 1.6 + k, 3)
      const fine = fbm(v.x * 7 + k, v.y * 7, v.z * 7, 2)
      const d = big * 0.5 + fine * 0.18
      v.multiplyScalar(1 + d)
      if (v.y < -0.45) v.y = -0.45 + (v.y + 0.45) * 0.3
      pos.setXYZ(i, v.x, v.y, v.z)
      const shade = 0.72 + Math.max(-0.3, Math.min(0.35, d * 1.6 + fine * 0.6))
      col.push(shade, shade * 0.97, shade * 0.92)
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
    g.computeVertexNormals()
    return g
  })

/** Anillo de calamar (crudo o frito). */
export const ringGeometry = (fried: boolean) =>
  cached(`geo:hk:ring:${fried}`, () => {
    const g = new THREE.TorusGeometry(0.055, fried ? 0.02 : 0.014, 10, 28)
    const pos = g.attributes.position
    const col: number[] = []
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i)
      const y = pos.getY(i)
      const z = pos.getZ(i)
      const n = fried ? lumps(x, y, z, 90, 0.4) : 0
      const k = 1 + n * 0.12
      pos.setXYZ(i, x * k, y * k, z * (1 + n * 0.3))
      const s = 0.82 + n * 0.25
      col.push(s, s, s)
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
    g.computeVertexNormals()
    return g
  })

/** Camarón: arco que se afina hacia la cola, con bandas de color. */
export const shrimpGeometry = () =>
  cached('geo:hk:shrimp', () => {
    const R = 0.062
    const arc = Math.PI * 1.25
    const g = new THREE.TorusGeometry(R, 0.026, 12, 30, arc)
    const pos = g.attributes.position
    const col: number[] = []
    const c = new THREE.Vector3()
    const v = new THREE.Vector3()
    const a = new THREE.Color('#f26a3a')
    const b = new THREE.Color('#fbd2b8')
    const tmp = new THREE.Color()
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i)
      let th = Math.atan2(v.y, v.x)
      if (th < -0.2) th += Math.PI * 2
      const t = Math.min(1, Math.max(0, th / arc))
      c.set(Math.cos(th) * R, Math.sin(th) * R, 0)
      v.sub(c).multiplyScalar(1 - t * 0.62).add(c)
      pos.setXYZ(i, v.x, v.y, v.z)
      const band = 0.5 + 0.5 * Math.sin(t * 34)
      const outer = Math.max(0, (Math.hypot(v.x, v.y) - R) / 0.026)
      tmp.copy(b).lerp(a, Math.min(1, band * 0.55 + outer * 0.6))
      col.push(tmp.r, tmp.g, tmp.b)
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
    g.computeVertexNormals()
    return g
  })

/** Cola del camarón (abanico). */
const tailGeometry = () =>
  cached('geo:hk:tail', () => {
    const s = new THREE.Shape()
    s.moveTo(0, 0)
    s.quadraticCurveTo(0.04, 0.03, 0.05, 0.05)
    s.lineTo(0, 0.035)
    s.lineTo(-0.05, 0.05)
    s.quadraticCurveTo(-0.04, 0.03, 0, 0)
    return new THREE.ShapeGeometry(s, 6)
  })

/** Lonja plana orgánica con superficie irregular (filete, milanesa, bisteck). */
export const slabGeometry = (key: string, w: number, d: number, seed: number, bump: number, thick = 0.05) =>
  cached(`geo:hk:slab:${key}`, () => {
    const rnd = seeded(seed)
    const shape = new THREE.Shape()
    const n = 56
    const ph = [rnd() * 6, rnd() * 6, rnd() * 6]
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2
      const r = 1 + Math.sin(a * 2 + ph[0]) * 0.09 + Math.sin(a * 3 + ph[1]) * 0.05 + Math.sin(a * 7 + ph[2]) * 0.025
      const x = Math.cos(a) * (w / 2) * r
      const y = Math.sin(a) * (d / 2) * r
      if (i === 0) shape.moveTo(x, y)
      else shape.lineTo(x, y)
    }
    const g = new THREE.ExtrudeGeometry(shape, {
      depth: thick,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.03,
      bevelSegments: 4,
      curveSegments: 56,
      steps: 1,
    })
    g.rotateX(-Math.PI / 2)
    const t = g.toNonIndexed()
    g.dispose()
    // subdivisión ligera para el relieve: se desplaza en Y según ruido
    const pos = t.attributes.position
    const col: number[] = []
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i)
      const y = pos.getY(i)
      const z = pos.getZ(i)
      const n = fbm(x * 9 + seed, 0, z * 9, 3)
      const top = y > thick * 0.5
      pos.setY(i, y + (top ? n * bump : 0))
      const edge = Math.min(1, Math.hypot(x / (w / 2), z / (d / 2)))
      const s = 0.85 + n * 0.9 - edge * 0.12
      col.push(s, s * 0.97, s * 0.93)
    }
    t.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
    // UV planas desde arriba
    const uv = new Float32Array(pos.count * 2)
    for (let i = 0; i < pos.count; i++) {
      uv[i * 2] = pos.getX(i) / w + 0.5
      uv[i * 2 + 1] = pos.getZ(i) / d + 0.5
    }
    t.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
    t.computeVertexNormals()
    return t
  })

/** Superficie apanada: textura de pan rallado (Canvas 2D) usada como mapa de relieve. */
const crumbBump = () =>
  cached('tex:hk:crumb', () => {
    const c = document.createElement('canvas')
    c.width = c.height = 256
    const ctx = c.getContext('2d')!
    ctx.fillStyle = '#808080'
    ctx.fillRect(0, 0, 256, 256)
    const rnd = seeded(5)
    for (let i = 0; i < 2600; i++) {
      const v = Math.floor(60 + rnd() * 160)
      ctx.fillStyle = `rgb(${v},${v},${v})`
      ctx.beginPath()
      ctx.arc(rnd() * 256, rnd() * 256, 0.8 + rnd() * 2.6, 0, Math.PI * 2)
      ctx.fill()
    }
    const t = new THREE.CanvasTexture(c)
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    t.repeat.set(3, 3)
    return t
  })

export const breadedMaterial = (hex: string) =>
  cached(
    `mat:hk:breaded:${hex}`,
    () =>
      new THREE.MeshPhysicalMaterial({
        color: hex,
        vertexColors: true,
        roughness: 0.72,
        bumpMap: crumbBump(),
        bumpScale: 3,
        clearcoat: 0.25,
        clearcoatRoughness: 0.5,
      }),
  )

/** Carne a la plancha con marcas de parrilla; tono base parametrizable. */
export const grillMaterial = (base: string, dark: string) =>
  cached(`mat:hk:grill:${base}:${dark}`, () => {
    const c = document.createElement('canvas')
    c.width = c.height = 512
    const ctx = c.getContext('2d')!
    ctx.fillStyle = base
    ctx.fillRect(0, 0, 512, 512)
    const rnd = seeded(91)
    for (let i = 0; i < 220; i++) {
      const y = rnd() * 512
      ctx.strokeStyle = rnd() > 0.5 ? 'rgba(255,220,180,0.10)' : 'rgba(0,0,0,0.14)'
      ctx.lineWidth = 1 + rnd() * 3
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.bezierCurveTo(170, y + (rnd() - 0.5) * 30, 340, y + (rnd() - 0.5) * 30, 512, y + (rnd() - 0.5) * 20)
      ctx.stroke()
    }
    ctx.strokeStyle = dark
    ctx.lineCap = 'round'
    for (let i = -3; i < 9; i++) {
      ctx.lineWidth = 13
      ctx.globalAlpha = 0.85
      ctx.beginPath()
      ctx.moveTo(i * 72, 0)
      ctx.lineTo(i * 72 + 260, 512)
      ctx.stroke()
    }
    ctx.globalAlpha = 1
    const map = new THREE.CanvasTexture(c)
    map.colorSpace = THREE.SRGBColorSpace
    map.anisotropy = 8
    return new THREE.MeshPhysicalMaterial({ map, bumpMap: map, bumpScale: 2, roughness: 0.5, clearcoat: 0.7, clearcoatRoughness: 0.25 })
  })

const roundBox = (key: string, w: number, h: number, d: number, r: number) =>
  cached(`geo:hk:rb:${key}`, () => new RoundedBoxGeometry(w, h, d, 2, r) as unknown as THREE.BufferGeometry)

const cyl = (key: string, rt: number, rb: number, h: number, seg = 28) =>
  cached(`geo:hk:cyl:${key}`, () => new THREE.CylinderGeometry(rt, rb, h, seg))

export const pieces = {
  fishCube: () => roundBox('fishcube', 0.075, 0.06, 0.07, 0.018),
  yuca: () => roundBox('yuca', 0.085, 0.075, 0.34, 0.03),
  potatoCube: () => roundBox('potcube', 0.07, 0.06, 0.07, 0.02),
  cheeseCube: () => roundBox('cheese', 0.08, 0.06, 0.08, 0.012),
  disc: () => cyl('disc', 1, 1, 1, 32),
  bead: () => shared.lowSphere(),
  tail: tailGeometry,
}

/** Lechuga, cebolla en pluma, etc. reutilizan las geometrías de PeruvianDishes. */
export { geo }

/* ───────────────────────────── Piezas básicas ───────────────────────────── */

type P = { position: V3; rotation?: V3; scale?: number }

/** Arroz moldeado con tinte (blanco, chaufa, arroz con mariscos) y "pintas" opcionales. */
export function TintedRice({
  position,
  r,
  h,
  seed,
  color = '#f3eee4',
  grains = 700,
  bits = [],
}: {
  position: V3
  r: number
  h: number
  seed: number
  color?: string
  grains?: number
  bits?: { color: string; count: number; size: number; kind?: 'bead' | 'chunk' | 'ring' }[]
}) {
  const onDome = (rnd: () => number, k = 1.0) => {
    let x = 0
    let y = 0
    let z = 0
    do {
      x = rnd() * 2 - 1
      y = rnd()
      z = rnd() * 2 - 1
    } while (x * x + y * y + z * z > 1 || x * x + y * y + z * z < 0.05)
    const l = Math.hypot(x, y, z)
    return [(x / l) * r * k, Math.max(0.01, (y / l) * h * k), (z / l) * r * k] as V3
  }
  const items = useMemo(
    () => scatter(seed, grains, (rnd) => ({ p: onDome(rnd, 1.01 + rnd() * 0.03), r: [rnd() * 6, rnd() * 6, rnd() * 6], s: [1, 1, 1] })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [r, h, seed, grains],
  )
  const bitItems = useMemo(
    () =>
      bits.map((b, j) =>
        scatter(seed + 17 * (j + 1), b.count, (rnd) => {
          const s = b.size * (0.75 + rnd() * 0.5)
          return { p: onDome(rnd, 1.03), r: [rnd() * 6, rnd() * 6, rnd() * 6], s: b.kind === 'chunk' ? [s, s * 0.7, s] : [s, s, s] }
        }),
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [r, h, seed, JSON.stringify(bits)],
  )
  return (
    <group position={position}>
      <mesh geometry={riceDomeGeometry()} material={matte(mixHex(color, '#ffffff', 0.05), 0.72)} scale={[r, h, r]} castShadow receiveShadow />
      <Scatter geometry={geo.grain()} material={sauceMaterial(mixHex(color, '#ffffff', 0.15), 0.42)} items={items} />
      {bits.map((b, j) => (
        <Scatter
          key={j}
          geometry={b.kind === 'chunk' ? shared.crumb() : b.kind === 'ring' ? geo.scallion() : shared.lowSphere()}
          material={sauceMaterial(b.color, 0.35)}
          items={bitItems[j]}
          castShadow
        />
      ))}
    </group>
  )
}

export function Fries({ position, count = 12, spread = 0.22, seed = 11, color = '#e8b85a', len = 1 }: P & { count?: number; spread?: number; seed?: number; color?: string; len?: number }) {
  const items = useMemo(
    () =>
      scatter(seed, count, (rnd) => {
        const [x, z] = disc(rnd, 0, spread)
        return {
          p: [x, 0.04 + rnd() * 0.08, z],
          r: [(rnd() - 0.5) * 0.35, rnd() * 6, (rnd() - 0.5) * 0.35],
          s: [1, 1, (0.65 + rnd() * 0.4) * len],
        }
      }),
    [seed, count, spread, len],
  )
  return (
    <group position={position}>
      <Scatter geometry={geo.fry()} material={sauceMaterial(color, 0.5)} items={items} castShadow />
    </group>
  )
}

export function YucaSticks({ position, rotation = [0, 0, 0], count = 5, seed = 21 }: P & { count?: number; seed?: number }) {
  const items = useMemo(
    () =>
      scatter(seed, count, (rnd, i) => ({
        p: [(i - (count - 1) / 2) * 0.085 + (rnd() - 0.5) * 0.02, 0.045 + (i % 2) * 0.03, (rnd() - 0.5) * 0.06],
        r: [(rnd() - 0.5) * 0.2, (rnd() - 0.5) * 0.4, (rnd() - 0.5) * 0.2],
        s: [1, 1, 0.8 + rnd() * 0.35],
      })),
    [seed, count],
  )
  return (
    <group position={position} rotation={rotation}>
      <Scatter geometry={pieces.yuca()} material={sauceMaterial('#f0d68f', 0.5)} items={items} castShadow />
    </group>
  )
}

export function Sarza({ position, spread = 0.16, seed = 31, scale = 1 }: P & { spread?: number; seed?: number }) {
  const strands = useMemo(
    () =>
      scatter(seed, 26, (rnd) => {
        const [x, z] = disc(rnd, 0, spread)
        const s = 0.55 + rnd() * 0.4
        return { p: [x, 0.05 + rnd() * 0.08, z], r: [(rnd() - 0.5) * 1.3, rnd() * 6, (rnd() - 0.5) * 1.3], s: [s, s, s] }
      }),
    [seed, spread],
  )
  const reds = useMemo(
    () =>
      scatter(seed + 3, 6, (rnd) => {
        const [x, z] = disc(rnd, 0, spread * 0.8)
        return { p: [x, 0.09 + rnd() * 0.04, z], r: [rnd() * 6, rnd() * 6, 0], s: [0.6, 0.7, 0.6] }
      }),
    [seed, spread],
  )
  const area = useMemo(
    () => (rnd: () => number): V3 => {
      const [x, z] = disc(rnd, 0, spread)
      return [x, 0.12 + rnd() * 0.04, z]
    },
    [spread],
  )
  return (
    <group position={position} scale={scale}>
      <Scatter geometry={geo.julienne()} material={onionMaterial('#a4507a')} items={strands} castShadow />
      <Scatter geometry={geo.chunk()} material={sauceMaterial('#d43a2c', 0.25)} items={reds} />
      <Greens seed={seed + 5} count={10} area={area} color="#3f8a2a" size={0.6} />
    </group>
  )
}

export function Lettuce({ position, rotation = [-1.2, 0.3, 0], scale = 1, color = '#6aa431' }: P & { color?: string }) {
  return <mesh geometry={geo.lettuce()} material={sauceMaterial(color, 0.42, true)} position={position} rotation={rotation} scale={scale} castShadow />
}

export function Slice({ position, rotation = [0, 0, 0], r = 0.1, h = 0.03, outer, inner }: P & { r?: number; h?: number; outer: string; inner: string }) {
  return (
    <group position={position} rotation={rotation}>
      <mesh geometry={pieces.disc()} material={sauceMaterial(outer, 0.3)} scale={[r, h, r]} castShadow />
      <mesh geometry={pieces.disc()} material={sauceMaterial(inner, 0.35)} scale={[r * 0.86, h * 1.04, r * 0.86]} />
    </group>
  )
}

export function Salad({ position, seed = 41 }: P & { seed?: number }) {
  return (
    <group position={position}>
      <Lettuce position={[0, 0.07, 0]} rotation={[-1.35, 0.4, 0.1]} scale={0.75} />
      <Slice position={[0.06, 0.1, 0.05]} rotation={[0.35, 0, 0.2]} r={0.07} h={0.025} outer="#cf2f28" inner="#e8604a" />
      <Slice position={[-0.07, 0.11, 0.02]} rotation={[0.3, 0, -0.25]} r={0.065} h={0.025} outer="#cf2f28" inner="#ea6a52" />
      <Slice position={[0.0, 0.12, -0.08]} rotation={[0.4, 0, 0.1]} r={0.05} h={0.02} outer="#3f7a2a" inner="#d9e6b0" />
      <Greens seed={seed} count={6} area={saladLeaves} color="#4c8f2c" size={0.6} />
    </group>
  )
}
const saladLeaves = (rnd: () => number): V3 => [(rnd() - 0.5) * 0.2, 0.13 + rnd() * 0.03, (rnd() - 0.5) * 0.2]

export function FriedEgg({ position, rotation = [0, 0, 0], scale = 1 }: P) {
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh geometry={eggWhiteGeometry()} material={sauceMaterial('#f8f4ec', 0.3)} castShadow receiveShadow />
      <mesh geometry={geo.half()} material={sauceMaterial('#f2a41e', 0.12)} position={[0.02, 0.012, 0.01]} scale={[0.065, -0.05, 0.065]} />
    </group>
  )
}
const eggWhiteGeometry = () =>
  cached('geo:hk:eggwhite', () => {
    const g = new THREE.CylinderGeometry(0.17, 0.18, 0.03, 48, 1)
    const pos = g.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i)
      const z = pos.getZ(i)
      const a = Math.atan2(z, x)
      const k = 1 + Math.sin(a * 3 + 1) * 0.12 + Math.sin(a * 5) * 0.06
      pos.setX(i, x * k)
      pos.setZ(i, z * k)
    }
    g.computeVertexNormals()
    return g
  })

export function Platano({ position, rotation = [0, 0, 0] }: P) {
  const items = useMemo<Placement[]>(
    () => [0, 1, 2].map((i) => ({ p: [(i - 1) * 0.1, 0.05 + (i === 1 ? 0.02 : 0), (i - 1) * 0.03], r: [0, 0.15 * (i - 1), 0], s: [0.055, 0.035, 0.18] })),
    [],
  )
  return (
    <group position={position} rotation={rotation}>
      <Scatter geometry={shared.sphere()} material={sauceMaterial('#c9792a', 0.3)} items={items} castShadow />
    </group>
  )
}

export function Lime({ position, rotation = [0.3, 0, 0], scale = 1 }: P) {
  return (
    <group position={position} rotation={rotation} scale={scale * 0.085}>
      <mesh geometry={geo.half()} material={sauceMaterial('#5d9a2a', 0.25)} castShadow />
      <mesh geometry={geo.cap()} material={sauceMaterial('#cfe48a', 0.35)} position={[0, 0.002, 0]} />
      <mesh geometry={geo.cap()} material={sauceMaterial('#e8f0b8', 0.4)} position={[0, 0.004, 0]} scale={0.25} />
    </group>
  )
}

export function Camote({ position, rotation = [0, 0, 0] }: P) {
  return (
    <group position={position} rotation={rotation}>
      <mesh geometry={pieces.disc()} material={sauceMaterial('#e8792a', 0.35)} position={[0, 0.05, 0]} rotation={[0.25, 0, 0.1]} scale={[0.12, 0.05, 0.1]} castShadow />
      <mesh geometry={pieces.disc()} material={sauceMaterial('#ef8a35', 0.35)} position={[0.08, 0.09, 0.03]} rotation={[0.5, 0.3, -0.2]} scale={[0.1, 0.045, 0.085]} castShadow />
    </group>
  )
}

/** Choclo peruano: trozo de mazorca con granos grandes. */
export function Choclo({ position, rotation = [0, 0, 0] }: P) {
  const kernels = useMemo<Placement[]>(() => {
    const out: Placement[] = []
    for (let row = 0; row < 7; row++)
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * Math.PI * 2 + (row % 2) * 0.26
        out.push({ p: [Math.cos(a) * 0.062, -0.1 + row * 0.033, Math.sin(a) * 0.062], r: [0, -a, 0], s: [0.022, 0.019, 0.02] })
      }
    return out
  }, [])
  return (
    <group position={position} rotation={rotation}>
      <group rotation={[0, 0, Math.PI / 2]} position={[0, 0.07, 0]}>
        <mesh geometry={pieces.disc()} material={matte('#e9dfae', 0.7)} scale={[0.058, 0.23, 0.058]} />
        <Scatter geometry={shared.lowSphere()} material={sauceMaterial('#f3e7b2', 0.35)} items={kernels} castShadow />
      </group>
    </group>
  )
}

export function Bread({ position, rotation = [0, 0, 0], scale = 1 }: P) {
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh geometry={breadGeometry()} material={breadMaterial()} castShadow receiveShadow />
    </group>
  )
}
export const breadGeometry = () =>
  cached('geo:hk:bread', () => {
    const g = new THREE.SphereGeometry(0.2, 40, 24)
    const pos = g.attributes.position
    const col: number[] = []
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i)
      let y = pos.getY(i)
      const z = pos.getZ(i)
      // pan francés: hendidura central y base plana
      const split = Math.exp(-Math.pow(z / 0.025, 2)) * Math.max(0, y) * 0.35
      y = y * 0.62 - split
      if (y < -0.04) y = -0.04 + (y + 0.04) * 0.2
      pos.setXYZ(i, x * 1.25, y, z)
      const s = y > 0.05 ? 0.78 + (Math.exp(-Math.pow(z / 0.03, 2)) * 0.35) : 0.95
      col.push(s, s * 0.96, s * 0.9)
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
    g.computeVertexNormals()
    return g
  })
export const breadMaterial = () => friedMaterial('#d79a52')

/** Cebolla salteada (aros dorados). */
export function OnionPile({ position, spread = 0.2, seed = 51, color = '#d9b06a' }: P & { spread?: number; seed?: number; color?: string }) {
  const items = useMemo(
    () =>
      scatter(seed, 22, (rnd) => {
        const [x, z] = disc(rnd, 0, spread)
        const s = 0.8 + rnd() * 0.5
        return { p: [x, 0.03 + rnd() * 0.06, z], r: [(rnd() - 0.5) * 1.1, rnd() * 6, (rnd() - 0.5) * 1.1], s: [s, s, s] }
      }),
    [seed, spread],
  )
  return (
    <group position={position}>
      <Scatter geometry={geo.ribbon()} material={onionMaterial(color)} items={items} castShadow />
    </group>
  )
}

/** Pila de camarones. */
export function Shrimps({ position, count = 5, spread = 0.18, seed = 61, y = 0.05, fried = false }: P & { count?: number; spread?: number; seed?: number; y?: number; fried?: boolean }) {
  const items = useMemo(
    () =>
      scatter(seed, count, (rnd) => {
        const [x, z] = disc(rnd, 0, spread)
        return { p: [x, y + rnd() * 0.05, z], r: [Math.PI / 2 + (rnd() - 0.5) * 0.5, (rnd() - 0.5) * 0.5, rnd() * 6], s: [1.55, 1.55, 1.55] }
      }),
    [seed, count, spread, y],
  )
  return (
    <group position={position}>
      <Scatter geometry={shrimpGeometry()} material={fried ? friedMaterial('#e0a04a') : vcolor('shrimp', 0.35, 0.8)} items={items} castShadow />
    </group>
  )
}

export function Rings({ position, count = 6, spread = 0.16, seed = 71, fried = false, y = 0.05 }: P & { count?: number; spread?: number; seed?: number; fried?: boolean; y?: number }) {
  const items = useMemo(
    () =>
      scatter(seed, count, (rnd) => {
        const [x, z] = disc(rnd, 0, spread)
        return { p: [x, y + rnd() * 0.06, z], r: [Math.PI / 2 + (rnd() - 0.5) * 0.9, rnd() * 6, 0], s: [1.35, 1.35, 1.35] }
      }),
    [seed, count, spread, y],
  )
  return (
    <group position={position}>
      <Scatter
        geometry={ringGeometry(fried)}
        material={fried ? friedMaterial('#e3b366') : sauceMaterial('#f4efe6', 0.3)}
        items={items}
        castShadow
      />
    </group>
  )
}

/** Montón de frituras irregulares (chicharrón, jalea, nuggets). */
export function FriedPile({ position, color, count = 14, spread = 0.3, size = 0.07, height = 0.16, seed = 81 }: P & { color: string; count?: number; spread?: number; size?: number; height?: number; seed?: number }) {
  const items = useMemo(
    () =>
      scatter(seed, count, (rnd) => {
        const [x, z] = disc(rnd, 0, spread)
        const fall = 1 - Math.hypot(x, z) / (spread * 1.2)
        const s = size * (0.75 + rnd() * 0.5)
        return { p: [x, s * 0.5 + fall * height * rnd(), z], r: [rnd() * 6, rnd() * 6, rnd() * 6], s: [s * 1.15, s * 0.85, s] }
      }),
    [seed, count, spread, size, height],
  )
  return (
    <group position={position}>
      <Scatter geometry={friedChunkGeometry(seed % 3)} material={friedMaterial(color)} items={items} castShadow />
    </group>
  )
}

/** Tiras de carne o pollo salteadas. */
export function Strips({ position, color, count = 18, spread = 0.3, seed = 91, y = 0.1 }: P & { color: string; count?: number; spread?: number; seed?: number; y?: number }) {
  const items = useMemo(
    () =>
      scatter(seed, count, (rnd) => {
        const [x, z] = disc(rnd, 0, spread)
        return { p: [x, y + rnd() * 0.1, z], r: [(rnd() - 0.5) * 0.9, rnd() * 6, (rnd() - 0.5) * 0.9], s: [0.8 + rnd() * 0.5, 1.2, 1] }
      }),
    [seed, count, spread, y],
  )
  return (
    <group position={position}>
      <Scatter geometry={geo.beef()} material={sauceMaterial(color, 0.32)} items={items} castShadow />
    </group>
  )
}

/** Cebolla roja, tomate y cebolla china del salteado criollo. */
export function SaltadoVeg({ position, spread = 0.3, seed = 101, y = 0.14 }: P & { spread?: number; seed?: number; y?: number }) {
  const onions = useMemo(
    () =>
      scatter(seed, 14, (rnd) => {
        const [x, z] = disc(rnd, 0, spread)
        const s = 0.8 + rnd() * 0.4
        return { p: [x, y + rnd() * 0.1, z], r: [(rnd() - 0.5) * 1.6, rnd() * 6, (rnd() - 0.5) * 1.6], s: [s, s, s] }
      }),
    [seed, spread, y],
  )
  const tomato = useMemo(
    () =>
      scatter(seed + 1, 6, (rnd) => {
        const [x, z] = disc(rnd, 0, spread * 0.9)
        return { p: [x, y + rnd() * 0.08, z], r: [rnd() * 6, rnd() * 6, rnd() * 6], s: [1, 1, 1] }
      }),
    [seed, spread, y],
  )
  const scallions = useMemo(
    () =>
      scatter(seed + 2, 10, (rnd) => {
        const [x, z] = disc(rnd, 0, spread)
        return { p: [x, y + rnd() * 0.1, z], r: [Math.PI / 2 + (rnd() - 0.5) * 0.8, rnd() * 6, 0], s: [1, 0.7 + rnd() * 0.5, 1] }
      }),
    [seed, spread, y],
  )
  return (
    <group position={position}>
      <Scatter geometry={geo.ribbon()} material={onionMaterial('#9a4466')} items={onions} castShadow />
      <Scatter geometry={geo.wedge()} material={sauceMaterial('#cf2f28', 0.2)} items={tomato} castShadow />
      <Scatter geometry={geo.scallion()} material={sauceMaterial('#6da443', 0.35)} items={scallions} />
    </group>
  )
}

/** Cubos de pescado, anillos y trozos de pulpo según la proteína (ceviche, sudado). */
export function Seafood({ protein, position, spread = 0.26, seed = 111, y = 0.08, cooked = false }: { protein: Protein; position: V3; spread?: number; seed?: number; y?: number; cooked?: boolean }) {
  const fish = protein === 'pescado' || protein === 'mariscos'
  const shrimp = protein === 'camaron' || protein === 'mariscos'
  const squid = protein === 'calamar' || protein === 'mariscos'
  const octo = protein === 'pulpo' || protein === 'mariscos'
  const cubes = useMemo(
    () =>
      scatter(seed, protein === 'mariscos' ? 22 : 40, (rnd) => {
        const [x, z] = disc(rnd, 0, spread)
        const heap = 1 - Math.hypot(x, z) / (spread * 1.15)
        return { p: [x, y + rnd() * 0.06 + heap * 0.16 * rnd(), z], r: [rnd() * 6, rnd() * 6, rnd() * 6], s: [1.3, 1.3, 1.3] }
      }),
    [seed, spread, y, protein],
  )
  const octoItems = useMemo(
    () =>
      scatter(seed + 9, protein === 'pulpo' ? 16 : 6, (rnd) => {
        const [x, z] = disc(rnd, 0, spread)
        const s = 0.06 + rnd() * 0.02
        const heap = 1 - Math.hypot(x, z) / (spread * 1.15)
        return { p: [x, y + rnd() * 0.06 + heap * 0.14 * rnd(), z], r: [rnd() * 6, rnd() * 6, rnd() * 6], s: [s * 1.3, s, s] }
      }),
    [seed, spread, y, protein],
  )
  return (
    <group position={position}>
      {fish && <Scatter geometry={pieces.fishCube()} material={sauceMaterial(cooked ? '#f6f1e6' : '#efe9dc', 0.32)} items={cubes} castShadow />}
      {octo && <Scatter geometry={shared.lowSphere()} material={sauceMaterial('#c97a8c', 0.3)} items={octoItems} castShadow />}
      {shrimp && <Shrimps position={[0, 0, 0]} count={protein === 'camaron' ? 14 : 7} spread={spread} seed={seed + 3} y={y + 0.08} />}
      {squid && <Rings position={[0, 0, 0]} count={protein === 'calamar' ? 22 : 9} spread={spread} seed={seed + 5} y={y + 0.06} />}
    </group>
  )
}

/** Mejillón (concha negra con carne naranja). */
export function Mussel({ position, rotation = [0, 0, 0] }: P) {
  return (
    <group position={position} rotation={rotation} scale={[0.11, 0.05, 0.06]}>
      <mesh geometry={geo.half()} material={sauceMaterial('#1b1a22', 0.2)} rotation={[Math.PI, 0, 0]} castShadow />
      <mesh geometry={geo.half()} material={sauceMaterial('#e8874a', 0.35)} scale={[0.7, 0.5, 0.65]} rotation={[Math.PI, 0, 0]} position={[0, 0.15, 0]} />
    </group>
  )
}

/* ───────────────────────────── Guarniciones por "slots" ───────────────────────────── */

export function SideItem({ side, position, rotY = 0, seed = 0 }: { side: Side; position: V3; rotY?: number; seed?: number }) {
  switch (side) {
    case 'arroz':
      return <TintedRice position={[position[0], position[1], position[2]]} r={0.27} h={0.24} seed={201 + seed} grains={520} />
    case 'papas':
      return <Fries position={position} count={11} spread={0.2} seed={211 + seed} />
    case 'ensalada':
      return <Salad position={position} seed={221 + seed} />
    case 'lechuga':
      return <Lettuce position={[position[0], position[1] + 0.09, position[2]]} rotation={[-1.1, rotY, 0.1]} scale={0.8} />
    case 'sarza':
      return <Sarza position={position} seed={231 + seed} />
    case 'yuca':
      return <YucaSticks position={position} rotation={[0, rotY + 0.4, 0]} seed={241 + seed} />
    case 'camote':
      return <Camote position={position} rotation={[0, rotY, 0]} />
    case 'choclo':
      return <Choclo position={position} rotation={[0, rotY + 0.6, 0]} />
    case 'huevo':
      return <FriedEgg position={[position[0], position[1] + 0.02, position[2]]} rotation={[0, rotY, 0]} />
    case 'platano':
      return <Platano position={position} rotation={[0, rotY + 0.5, 0]} />
    case 'limon':
      return <Lime position={[position[0], position[1] + 0.05, position[2]]} rotation={[0.9, rotY, 0.2]} />
    case 'cebolla':
      return <OnionPile position={position} spread={0.14} seed={251 + seed} />
    case 'pan':
      return <Bread position={[position[0], position[1] + 0.07, position[2]]} rotation={[0, rotY + 0.6, 0]} scale={0.8} />
    default:
      return null
  }
}

/** Coloca las guarniciones del plato en los huecos que define cada presentación. */
export function Sides({ dish, slots, skip = [] }: { dish: Dish; slots: [number, number, number, number][]; skip?: Side[] }) {
  const list = dish.sides.filter((s) => !skip.includes(s) && s !== 'salsa' && s !== 'fideos' && s !== 'chicharron')
  return (
    <>
      {list.slice(0, slots.length).map((s, i) => (
        <SideItem key={s} side={s} position={[slots[i][0], slots[i][1], slots[i][2]]} rotY={slots[i][3]} seed={i * 7} />
      ))}
    </>
  )
}

/* ───────────────────────────── Maridaje en copita ───────────────────────────── */

/** Color de la bebida sugerida (chicha, maracuyá, cerveza…) para la copita del plato. */
export function pairingLiquid(dish: Dish): string | null {
  const p = dish.pairing.toLowerCase()
  if (!p) return null
  if (p.includes('chicha')) return '#3a0a2c'
  if (p.includes('maracuy')) return '#f2b21c'
  if (p.includes('inca')) return '#f2d21c'
  if (p.includes('coca')) return '#2a0e08'
  if (p.includes('cerveza')) return '#d9a030'
  if (p.includes('vino blanco')) return '#e6d58a'
  if (p.includes('vino') || p.includes('borgoña')) return '#4a0a1c'
  if (p.includes('limonada')) return '#c9e06a'
  if (p.includes('café')) return '#2b160d'
  if (p.includes('naranja')) return '#f59b1c'
  if (p.includes('papaya') || p.includes('jugo')) return '#f08a3c'
  return null
}

export function PairingGlass({ dish, quality, position }: { dish: Dish; quality: Quality; position: V3 }) {
  const liquid = pairingLiquid(dish)
  if (!liquid) return null
  return <Tumbler position={position} liquid={liquid} quality={quality} />
}

/* ───────────────────────────── Salsas ───────────────────────────── */

export function SaucePool({ position, color, radius = 0.5, wobble = 0.12, seed = 7, rough = 0.16 }: { position: V3; color: string; radius?: number; wobble?: number; seed?: number; rough?: number }) {
  return (
    <mesh
      geometry={poolGeometry(`hk-${seed}-${radius}-${wobble}`, radius, wobble, seed)}
      material={sauceMaterial(color, rough)}
      position={position}
      receiveShadow
    />
  )
}

export { EggHalf, Olive, TomatoHalf, Greens, Scatter, disc, scatter, mixHex }
export type { Placement }
