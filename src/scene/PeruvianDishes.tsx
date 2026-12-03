import { useMemo } from 'react'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three-stdlib'
import type { Dish } from '../data/dishes'
import type { V3 } from './choreography'
import { TUMBLER_HONDO, TUMBLER_LLANO, TUMBLER_RECT } from './anchors'
import { Greens, Flakes, Plate, Scatter, Tumbler, disc, mixHex, scatter, type Placement } from './dishParts'
import {
  cached,
  ceramicMaterial,
  matte,
  poolGeometry,
  sauceMaterial,
  seeded,
  shared,
  swoosh,
  type Quality,
} from './resources'

/* ──────────────────────────────────────────────────────────────────────────
 *  Cocina peruana modelada en 3D (procedural, sin archivos externos):
 *  LOMO SALTADO · CAUSA LIMEÑA · TACACHO CON CECINA · AJÍ DE GALLINA
 *  Basado en las fotos de referencia de cada plato.
 * ────────────────────────────────────────────────────────────────────────── */

/* ───────────────────────────── Ruido y geometrías ───────────────────────────── */

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/** Ruido orgánico barato (suma de senos) para superficies de puré, masa y carne. */
export function lumps(x: number, y: number, z: number, f: number, ph: number) {
  return (
    Math.sin(x * f + ph) * Math.sin(z * f * 1.13 + ph * 1.7) * 0.5 +
    Math.sin(y * f * 1.41 + x * f * 0.6 + ph * 2.3) * 0.3 +
    Math.sin((x + z) * f * 2.7 + ph * 0.7) * 0.2
  )
}

/** Ruido de valor 3D (irregular, sin patrones de rejilla) + fBm. */
function hash3(x: number, y: number, z: number) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1440662683)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295
}
function vnoise(x: number, y: number, z: number) {
  const xi = Math.floor(x)
  const yi = Math.floor(y)
  const zi = Math.floor(z)
  const f = (t: number) => t * t * (3 - 2 * t)
  const u = f(x - xi)
  const v = f(y - yi)
  const w = f(z - zi)
  const l = (a: number, b: number, t: number) => a + (b - a) * t
  return l(
    l(l(hash3(xi, yi, zi), hash3(xi + 1, yi, zi), u), l(hash3(xi, yi + 1, zi), hash3(xi + 1, yi + 1, zi), u), v),
    l(l(hash3(xi, yi, zi + 1), hash3(xi + 1, yi, zi + 1), u), l(hash3(xi, yi + 1, zi + 1), hash3(xi + 1, yi + 1, zi + 1), u), v),
    w,
  )
}
export function fbm(x: number, y: number, z: number, octaves = 4) {
  let sum = 0
  let amp = 0.5
  let fr = 1
  for (let o = 0; o < octaves; o++) {
    sum += vnoise(x * fr + o * 17.3, y * fr - o * 9.1, z * fr + o * 5.7) * amp
    fr *= 2.03
    amp *= 0.5
  }
  return sum - 0.47
}

/** Cúpula de arroz moldeado (base continua bajo los granos). */
export function riceDomeGeometry() {
  return cached('geo:pe:ricedome', () => {
    const g = new THREE.SphereGeometry(1, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2)
    const pos = g.attributes.position
    const v = new THREE.Vector3()
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i)
      const k = 1 + lumps(v.x, v.y, v.z, 9, 1.3) * 0.025
      pos.setXYZ(i, v.x * k, v.y * k, v.z * k)
    }
    g.computeVertexNormals()
    return g
  })
}

/** Capa de causa: cilindro con superficie de puré prensado. */
function causaLayerGeometry(key: string, r: number, h: number, seed: number, topAmp: number) {
  return cached(`geo:pe:causa:${key}`, () => {
    const g = new THREE.CylinderGeometry(r, r * 1.01, h, 72, 8, false)
    const pos = g.attributes.position
    const v = new THREE.Vector3()
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i)
      const n = fbm(v.x * 16 + seed, v.y * 16, v.z * 16, 3) * 1.6
      const radial = Math.hypot(v.x, v.z)
      if (Math.abs(v.y) < h / 2 - 1e-4 || radial > r * 0.97) {
        const k = 1 + n * 0.018
        v.x *= k
        v.z *= k
      }
      if (v.y > h / 2 - 1e-4) v.y += n * topAmp * (radial / r)
      pos.setXYZ(i, v.x, v.y, v.z)
    }
    g.computeVertexNormals()
    return g
  })
}

/** Bola de tacacho: plátano majado con costra dorada y trozos visibles. */
function tacachoGeometry() {
  return cached('geo:pe:tacacho', () => {
    const g = new THREE.IcosahedronGeometry(1, 28)
    const pos = g.attributes.position
    const col: number[] = []
    const v = new THREE.Vector3()
    const gold = new THREE.Color('#d9a441')
    const pale = new THREE.Color('#ecc767')
    const crust = new THREE.Color('#9a6420')
    const c = new THREE.Color()
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).normalize()
      // trozos de plátano majado: grumos grandes + textura fina, sin patrón regular
      const chunky = fbm(v.x * 3.2 + 10, v.y * 3.2, v.z * 3.2, 3)
      const fine = fbm(v.x * 11, v.y * 11 + 3, v.z * 11, 2)
      const d = chunky * 0.32 + fine * 0.07
      v.multiplyScalar(1 + d)
      if (v.y < -0.55) v.y = -0.55 - (v.y + 0.55) * 0.15 // base apoyada
      pos.setXYZ(i, v.x, v.y, v.z)
      c.copy(gold).lerp(pale, smooth(0.01, 0.07, d)).lerp(crust, smooth(-0.01, -0.07, d) * 0.9)
      col.push(c.r, c.g, c.b)
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
    g.computeVertexNormals()
    return g
  })
}

/** Lonja de cecina: contorno orgánico con borde grueso (la textura aporta fibras y parrilla). */
export function cecinaGeometry(key: string, w: number, d: number, seed: number) {
  return cached(`geo:pe:cecina:${key}`, () => {
    const rnd = seeded(seed)
    const shape = new THREE.Shape()
    const n = 48
    const ph = [rnd() * 6, rnd() * 6, rnd() * 6]
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2
      const r = 1 + Math.sin(a * 2 + ph[0]) * 0.1 + Math.sin(a * 5 + ph[1]) * 0.05 + Math.sin(a * 11 + ph[2]) * 0.02
      const x = Math.cos(a) * (w / 2) * r
      const y = Math.sin(a) * (d / 2) * r
      if (i === 0) shape.moveTo(x, y)
      else shape.lineTo(x, y)
    }
    const g = new THREE.ExtrudeGeometry(shape, {
      depth: 0.03,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.04,
      bevelSegments: 5,
      curveSegments: 48,
    })
    g.rotateX(-Math.PI / 2)
    // UV planas desde arriba (la textura cubre toda la lonja)
    const pos = g.attributes.position
    const uv = g.attributes.uv
    for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / w + 0.5, pos.getZ(i) / d + 0.5)
    uv.needsUpdate = true
    g.computeVertexNormals()
    return g
  })
}

/** Textura de carne a la parrilla: fibras, grasa, costra y marcas de parrilla (Canvas 2D). */
export function cecinaMaterial() {
  return cached('mat:pe:cecina', () => {
    const c = document.createElement('canvas')
    c.width = c.height = 512
    const ctx = c.getContext('2d')!
    const g = ctx.createRadialGradient(256, 256, 40, 256, 256, 300)
    g.addColorStop(0, '#6b2a17')
    g.addColorStop(0.7, '#5a2113')
    g.addColorStop(1, '#2e0f08')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 512, 512)
    const rnd = seeded(77)
    // fibras
    for (let i = 0; i < 260; i++) {
      const y = rnd() * 512
      ctx.strokeStyle = rnd() > 0.5 ? 'rgba(140,62,34,0.35)' : 'rgba(40,12,6,0.35)'
      ctx.lineWidth = 1 + rnd() * 3
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.bezierCurveTo(170, y + (rnd() - 0.5) * 30, 340, y + (rnd() - 0.5) * 30, 512, y + (rnd() - 0.5) * 20)
      ctx.stroke()
    }
    // vetas de grasa caramelizada
    for (let i = 0; i < 18; i++) {
      ctx.fillStyle = `rgba(170,92,48,${0.15 + rnd() * 0.2})`
      ctx.beginPath()
      ctx.ellipse(rnd() * 512, rnd() * 512, 20 + rnd() * 50, 4 + rnd() * 8, rnd() * 3, 0, Math.PI * 2)
      ctx.fill()
    }
    // marcas de parrilla
    ctx.strokeStyle = 'rgba(18,6,3,0.82)'
    ctx.lineCap = 'round'
    for (let i = -3; i < 9; i++) {
      ctx.lineWidth = 14
      ctx.beginPath()
      ctx.moveTo(i * 70, 0)
      ctx.lineTo(i * 70 + 260, 512)
      ctx.stroke()
    }
    const map = new THREE.CanvasTexture(c)
    map.colorSpace = THREE.SRGBColorSpace
    map.anisotropy = 8
    const bump = new THREE.CanvasTexture(c)
    return new THREE.MeshPhysicalMaterial({
      map,
      bumpMap: bump,
      bumpScale: 2.2,
      roughness: 0.48,
      clearcoat: 0.75,
      clearcoatRoughness: 0.22,
    })
  })
}

/** Plato rectangular de porcelana (tacacho). */
export function rectPlateGeometries() {
  const base = cached('geo:pe:rect:base', () => {
    const g = new RoundedBoxGeometry(2.5, 0.05, 1.5, 4, 0.024) as unknown as THREE.BufferGeometry
    g.translate(0, 0, 0)
    return g
  })
  const rim = cached('geo:pe:rect:rim', () => {
    const rr = (s: THREE.Shape | THREE.Path, w: number, h: number, r: number) => {
      const x = -w / 2
      const y = -h / 2
      s.moveTo(x + r, y)
      s.lineTo(x + w - r, y)
      s.quadraticCurveTo(x + w, y, x + w, y + r)
      s.lineTo(x + w, y + h - r)
      s.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
      s.lineTo(x + r, y + h)
      s.quadraticCurveTo(x, y + h, x, y + h - r)
      s.lineTo(x, y + r)
      s.quadraticCurveTo(x, y, x + r, y)
    }
    const outer = new THREE.Shape()
    rr(outer, 2.5, 1.5, 0.16)
    const hole = new THREE.Path()
    rr(hole, 2.24, 1.24, 0.08)
    outer.holes.push(hole)
    const g = new THREE.ExtrudeGeometry(outer, {
      depth: 0.05,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.02,
      bevelSegments: 5,
      curveSegments: 16,
    })
    g.rotateX(-Math.PI / 2)
    g.translate(0, 0.005, 0)
    return g
  })
  return { base, rim }
}

export const geo = {
  grain: () => cached('geo:pe:grain', () => new THREE.CapsuleGeometry(0.0095, 0.022, 3, 6)),
  fry: () => cached('geo:pe:fry', () => new RoundedBoxGeometry(0.062, 0.056, 0.42, 2, 0.016) as unknown as THREE.BufferGeometry),
  beef: () =>
    cached('geo:pe:beef', () => {
      // tira de lomo: irregular, curvada y con bordes desgarrados
      const g = new THREE.BoxGeometry(0.22, 0.034, 0.075, 16, 2, 6)
      const pos = g.attributes.position
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i)
        const y = pos.getY(i)
        const z = pos.getZ(i)
        const n = lumps(x, y, z, 40, 1.1)
        const taper = 1 - Math.pow(Math.abs(x) / 0.11, 3) * 0.45
        pos.setXYZ(i, x, y * (1 + n * 0.5) + Math.sin(x * 16) * 0.012 + x * x * 0.5, z * taper * (1 + n * 0.18))
      }
      g.computeVertexNormals()
      return g
    }),
  ribbon: () =>
    cached('geo:pe:ribbon', () => {
      // lámina curva de cebolla (segmento de anillo)
      const g = new THREE.CylinderGeometry(0.12, 0.12, 0.05, 20, 1, true, 0, 1.7)
      return g
    }),
  julienne: () => cached('geo:pe:julienne', () => new THREE.CylinderGeometry(0.16, 0.16, 0.018, 18, 1, true, 0, 1.25)),
  wedge: () =>
    cached('geo:pe:wedge', () => {
      const g = new THREE.SphereGeometry(0.085, 16, 12, 0, 1.15)
      g.scale(1, 0.95, 1)
      return g
    }),
  scallion: () => cached('geo:pe:scallion', () => new THREE.CylinderGeometry(0.017, 0.017, 0.16, 10, 1)),
  half: () => cached('geo:pe:half', () => new THREE.SphereGeometry(1, 32, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2)),
  cap: () =>
    cached('geo:pe:cap', () => {
      const g = new THREE.CircleGeometry(1, 40)
      g.rotateX(-Math.PI / 2)
      return g
    }),
  strand: () => cached('geo:pe:strand', () => new THREE.TorusGeometry(0.15, 0.0085, 5, 24, 1.7)),
  chunk: () => cached('geo:pe:chunk', () => new RoundedBoxGeometry(0.05, 0.035, 0.04, 1, 0.01) as unknown as THREE.BufferGeometry),
  lettuce: () =>
    cached('geo:pe:lettuce', () => {
      const g = new THREE.RingGeometry(0.004, 0.3, 64, 14)
      g.scale(1.05, 0.82, 1)
      const pos = g.attributes.position
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i)
        const y = pos.getY(i)
        const edge = Math.max(Math.abs(x) / 0.31, Math.abs(y) / 0.24)
        const ruffle = (Math.sin(Math.atan2(y, x) * 9) * 0.022 + Math.sin(Math.atan2(y, x) * 23) * 0.008) * smooth(0.55, 1, edge)
        pos.setZ(i, ruffle + (x * x + y * y) * 0.45 + Math.sin(x * 9) * 0.02)
      }
      g.computeVertexNormals()
      return g
    }),
}

/* ───────────────────────────── Piezas compartidas ───────────────────────────── */

/** Arroz moldeado: cúpula + 520 granos instanciados sobre su superficie. */
export function Rice({ position, r, h, seed }: { position: V3; r: number; h: number; seed: number }) {
  const grains = useMemo(
    () =>
      scatter(seed, 820, (rnd) => {
        let x = 0
        let y = 0
        let z = 0
        do {
          x = rnd() * 2 - 1
          y = rnd()
          z = rnd() * 2 - 1
        } while (x * x + y * y + z * z > 1 || x * x + y * y + z * z < 0.05)
        const l = Math.hypot(x, y, z)
        x /= l
        y /= l
        z /= l
        const k = 1.01 + rnd() * 0.03
        return { p: [x * r * k, Math.max(0.01, y * h * k), z * r * k], r: [rnd() * 6, rnd() * 6, rnd() * 6], s: [1, 1, 1] }
      }),
    [r, h, seed],
  )
  return (
    <group position={position}>
      <mesh geometry={riceDomeGeometry()} material={matte('#f1ece2', 0.7)} scale={[r, h, r]} castShadow receiveShadow />
      <Scatter geometry={geo.grain()} material={sauceMaterial('#f6f2ea', 0.42)} items={grains} />
    </group>
  )
}

/** Medio huevo duro con la yema hacia arriba. */
export function EggHalf({ position, rotation = [0, 0, 0], size = 0.1 }: { position: V3; rotation?: V3; size?: number }) {
  return (
    <group position={position} rotation={rotation} scale={[size, size * 0.62, size * 1.32]}>
      <mesh geometry={geo.half()} material={sauceMaterial('#f6f2ea', 0.3)} castShadow />
      <mesh geometry={geo.cap()} material={matte('#f8f5ef', 0.55)} position={[0, 0.001, 0]} />
      <mesh geometry={geo.half()} material={matte('#f0b22e', 0.7)} position={[0, 0.02, 0]} scale={[0.52, -0.35, 0.5]} />
    </group>
  )
}

/** Medio tomate cherry con la cara cortada visible. */
export function TomatoHalf({ position, rotation = [0, 0, 0], size = 0.085 }: { position: V3; rotation?: V3; size?: number }) {
  const seeds = useMemo<Placement[]>(
    () =>
      Array.from({ length: 6 }, (_, i) => {
        const a = (i / 6) * Math.PI * 2
        return { p: [Math.cos(a) * 0.45, 0.012, Math.sin(a) * 0.45], r: [0, -a, 0], s: [0.12, 0.05, 0.07] }
      }),
    [],
  )
  return (
    <group position={position} rotation={rotation} scale={[size, size, size]}>
      <mesh geometry={geo.half()} material={sauceMaterial('#d1302a', 0.18)} castShadow />
      <mesh geometry={geo.cap()} material={sauceMaterial('#e8604a', 0.3)} position={[0, 0.002, 0]} />
      <mesh geometry={geo.cap()} material={sauceMaterial('#f2a07c', 0.35)} position={[0, 0.006, 0]} scale={0.32} />
      <Scatter geometry={shared.sphere()} material={sauceMaterial('#f6d9a0', 0.3)} items={seeds} />
    </group>
  )
}

export function Olive({ position, color = '#151313' }: { position: V3; color?: string }) {
  return <mesh geometry={shared.sphere()} material={sauceMaterial(color, 0.12)} position={position} scale={[0.05, 0.045, 0.066]} castShadow />
}

/* ───────────────────────────── LOMO SALTADO ───────────────────────────── */

const lomoParsley = (rnd: () => number): V3 => {
  const [x, z] = disc(rnd, 0, 0.36, 0.22, 0.05)
  return [x, 0.34 + rnd() * 0.08, z]
}
const riceParsley = (rnd: () => number): V3 => {
  const [x, z] = disc(rnd, 0, 0.16, -0.36, -0.12)
  return [x, 0.33 + rnd() * 0.03, z]
}

export function LomoSaltado({ dish, quality }: { dish: Dish; quality: Quality }) {
  const fries = useMemo(
    () =>
      scatter(101, 17, (rnd, i) => {
        const a = -1.1 + (i / 17) * 2.6 + (rnd() - 0.5) * 0.3
        const rr = 0.38 + rnd() * 0.32
        return {
          p: [0.2 + Math.cos(a) * rr * 0.8, 0.085 + rnd() * 0.07, 0.12 + Math.sin(a) * rr * 0.7],
          r: [(rnd() - 0.5) * 0.3, a + Math.PI / 2 + (rnd() - 0.5) * 0.9, (rnd() - 0.5) * 0.4],
          s: [1, 1, 0.75 + rnd() * 0.4],
        }
      }),
    [],
  )
  const beef = useMemo(
    () =>
      scatter(103, 26, (rnd) => {
        const [x, z] = disc(rnd, 0, 0.36, 0.22, 0.04)
        return { p: [x, 0.2 + rnd() * 0.13, z], r: [(rnd() - 0.5) * 0.9, rnd() * 6, (rnd() - 0.5) * 0.9], s: [0.85 + rnd() * 0.5, 1, 1] }
      }),
    [],
  )
  const onions = useMemo(
    () =>
      scatter(107, 18, (rnd) => {
        const [x, z] = disc(rnd, 0, 0.38, 0.22, 0.06)
        const s = 0.8 + rnd() * 0.5
        return { p: [x, 0.24 + rnd() * 0.12, z], r: [(rnd() - 0.5) * 1.6, rnd() * 6, (rnd() - 0.5) * 1.6], s: [s, s, s] }
      }),
    [],
  )
  const tomato = useMemo(
    () =>
      scatter(109, 7, (rnd) => {
        const [x, z] = disc(rnd, 0, 0.32, 0.24, 0.08)
        return { p: [x, 0.25 + rnd() * 0.1, z], r: [rnd() * 6, rnd() * 6, rnd() * 6], s: [1, 1, 1] }
      }),
    [],
  )
  const scallions = useMemo(
    () =>
      scatter(113, 12, (rnd) => {
        const [x, z] = disc(rnd, 0, 0.42, 0.22, 0.05)
        return { p: [x, 0.24 + rnd() * 0.12, z], r: [Math.PI / 2 + (rnd() - 0.5) * 0.8, rnd() * 6, 0], s: [1, 0.7 + rnd() * 0.6, 1] }
      }),
    [],
  )
  return (
    <group>
      <Plate kind="llano" tone="porcelain" />
      <mesh
        geometry={poolGeometry('sillao', 0.5, 0.12, 21)}
        material={sauceMaterial(mixHex('#4a170c', dish.primary, 0.12), 0.14)}
        position={[0.22, 0.05, 0.08]}
        receiveShadow
      />
      <Rice position={[-0.36, 0.05, -0.12]} r={0.34} h={0.29} seed={131} />
      <Scatter geometry={geo.fry()} material={sauceMaterial('#e8b85a', 0.5)} items={fries} castShadow />
      <Scatter geometry={geo.beef()} material={sauceMaterial('#4d2213', 0.32)} items={beef} castShadow />
      <Scatter geometry={geo.ribbon()} material={onionMaterial('#9a4466')} items={onions} castShadow />
      <Scatter geometry={geo.wedge()} material={sauceMaterial('#cf2f28', 0.2)} items={tomato} castShadow />
      <Scatter geometry={geo.scallion()} material={sauceMaterial('#6da443', 0.35)} items={scallions} />
      <Greens seed={117} count={40} area={lomoParsley} color="#3f7d24" size={0.6} />
      <Greens seed={119} count={14} area={riceParsley} color="#4a8a2a" size={0.55} />
      <Tumbler position={TUMBLER_LLANO} liquid="#3a0a2c" quality={quality} />
    </group>
  )
}

/* ───────────────────────────── CAUSA LIMEÑA ───────────────────────────── */

const causaParsley = (rnd: () => number): V3 => [0.0 + (rnd() - 0.5) * 0.12, 0.67 + rnd() * 0.06, -0.06 + (rnd() - 0.5) * 0.1]

export function Causa({ dish, quality }: { dish: Dish; quality: Quality }) {
  const R = 0.42
  const fillingBits = useMemo(
    () =>
      scatter(201, 34, (rnd, i) => {
        const a = rnd() * Math.PI * 2
        const r = R * 1.02
        return {
          p: [Math.cos(a) * r, 0.25 + rnd() * 0.1, Math.sin(a) * r],
          r: [rnd() * 6, -a, rnd() * 6],
          s: i % 3 === 0 ? [1.4, 1, 0.7] : [1, 1, 1],
        }
      }),
    [],
  )
  const reds = useMemo(
    () =>
      scatter(203, 12, (rnd) => {
        const a = rnd() * Math.PI * 2
        return { p: [Math.cos(a) * R * 1.02, 0.27 + rnd() * 0.08, Math.sin(a) * R * 1.02], r: [rnd() * 6, -a, 0], s: [1.2, 1, 0.8] }
      }),
    [],
  )
  const yellow = matte(mixHex('#f2c443', dish.primary, 0.12), 0.82)
  return (
    <group>
      <Plate kind="hondo" tone="striped" />
      {/* capas: papa amarilla · relleno · papa amarilla */}
      <mesh geometry={causaLayerGeometry('base', R, 0.2, 1.7, 0)} material={yellow} position={[0, 0.13, 0]} castShadow receiveShadow />
      <mesh
        geometry={causaLayerGeometry('fill', R * 1.015, 0.13, 3.1, 0)}
        material={matte('#f0eadc', 0.7)}
        position={[0, 0.295, 0]}
        castShadow
        receiveShadow
      />
      <mesh geometry={causaLayerGeometry('top', R, 0.2, 5.3, 0.025)} material={yellow} position={[0, 0.46, 0]} castShadow receiveShadow />
      <Scatter geometry={geo.chunk()} material={sauceMaterial('#7dab45', 0.35)} items={fillingBits} />
      <Scatter geometry={geo.chunk()} material={sauceMaterial('#c8342a', 0.3)} items={reds} />
      {/* decoración superior */}
      <EggHalf position={[-0.14, 0.59, -0.13]} rotation={[-0.45, 0.5, 0.15]} size={0.13} />
      <EggHalf position={[0.16, 0.59, -0.15]} rotation={[-0.45, -0.6, -0.15]} size={0.13} />
      <TomatoHalf position={[-0.17, 0.6, 0.08]} rotation={[0.95, 0.3, 0.2]} size={0.085} />
      <TomatoHalf position={[0.1, 0.61, 0.12]} rotation={[1.05, -0.2, -0.1]} size={0.095} />
      <Olive position={[-0.03, 0.635, -0.01]} />
      <Greens seed={209} count={9} area={causaParsley} color="#3f8a2a" size={0.8} />
      <Tumbler position={TUMBLER_HONDO} liquid="#eadfae" quality={quality} />
    </group>
  )
}

/* ───────────────────────────── TACACHO CON CECINA ───────────────────────────── */

const sarzaBits = (rnd: () => number): V3 => [0.08 + (rnd() - 0.5) * 0.7, 0.1 + rnd() * 0.07, 0.3 + (rnd() - 0.5) * 0.3]
const charapitaLeaves = (rnd: () => number): V3 => [0.86 + (rnd() - 0.5) * 0.16, 0.08 + rnd() * 0.04, 0.02 + (rnd() - 0.5) * 0.2]

export function Tacacho({ dish, quality }: { dish: Dish; quality: Quality }) {
  const plate = rectPlateGeometries()
  const porcelain = ceramicMaterial('porcelain')
  const strands = useMemo(
    () =>
      scatter(301, 54, (rnd) => {
        const x = 0.08 + (rnd() - 0.5) * 0.78
        const z = 0.3 + (rnd() - 0.5) * 0.34
        const s = 0.8 + rnd() * 0.6
        return { p: [x, 0.07 + rnd() * 0.11, z], r: [(rnd() - 0.5) * 1.2, rnd() * 6, (rnd() - 0.5) * 1.2], s: [s, s, s] }
      }),
    [],
  )
  const purple = useMemo(
    () =>
      scatter(303, 9, (rnd) => {
        const x = 0.08 + (rnd() - 0.5) * 0.6
        return { p: [x, 0.13 + rnd() * 0.07, 0.3 + (rnd() - 0.5) * 0.26], r: [(rnd() - 0.5) * 1.2, rnd() * 6, 0], s: [0.8, 0.8, 0.8] }
      }),
    [],
  )
  const tomatoStrips = useMemo(
    () =>
      scatter(305, 6, (rnd) => ({
        p: [0.08 + (rnd() - 0.5) * 0.55, 0.15 + rnd() * 0.06, 0.32 + (rnd() - 0.5) * 0.2],
        r: [(rnd() - 0.5) * 0.4, rnd() * 6, (rnd() - 0.5) * 0.4],
        s: [0.5, 0.9, 0.35],
      })),
    [],
  )
  const peppers = useMemo(
    () =>
      scatter(307, 6, (rnd, i) => ({
        p: [0.8 + (i % 3) * 0.075 + rnd() * 0.02, 0.075, -0.1 + Math.floor(i / 3) * 0.1 + rnd() * 0.03],
        s: [0.042, 0.038, 0.045],
      })),
    [],
  )
  const stems = useMemo<Placement[]>(
    () => peppers.map((p) => ({ p: [p.p[0], p.p[1] + 0.06, p.p[2] - 0.01], r: [-0.4, 0, 0.3], s: [0.35, 0.55, 0.35] })),
    [peppers],
  )
  return (
    <group>
      <mesh geometry={plate.base} material={porcelain} castShadow receiveShadow />
      <mesh geometry={plate.rim} material={porcelain} castShadow receiveShadow />
      <mesh
        geometry={cecinaGeometry('a', 0.66, 0.5, 7)}
        material={cecinaMaterial()}
        position={[-0.08, 0.075, -0.24]}
        rotation={[0.08, 0.25, 0.04]}
        castShadow
        receiveShadow
      />
      <mesh
        geometry={cecinaGeometry('b', 0.62, 0.48, 13)}
        material={cecinaMaterial()}
        position={[0.4, 0.1, -0.22]}
        rotation={[-0.05, -0.35, -0.08]}
        castShadow
        receiveShadow
      />
      <mesh
        geometry={tacachoGeometry()}
        material={vertexMatte()}
        position={[-0.68, 0.27, 0.12]}
        scale={[0.27, 0.27, 0.27]}
        castShadow
        receiveShadow
      />
      <Scatter geometry={geo.julienne()} material={onionMaterial('#efe6d2')} items={strands} castShadow />
      <Scatter geometry={geo.julienne()} material={onionMaterial('#a4587c')} items={purple} />
      <Scatter geometry={geo.chunk()} material={sauceMaterial('#d5402f', 0.25)} items={tomatoStrips} />
      <Greens seed={311} count={14} area={sarzaBits} color="#4c8f2c" />
      <Scatter geometry={shared.sphere()} material={sauceMaterial(mixHex('#f39a1e', dish.secondary, 0.2), 0.16)} items={peppers} castShadow />
      <Scatter geometry={geo.scallion()} material={matte('#3f7a22', 0.5)} items={stems} />
      <Greens seed={313} count={10} area={charapitaLeaves} color="#3f8a2a" />
      <Tumbler position={TUMBLER_RECT} liquid="#c43a37" quality={quality} />
    </group>
  )
}

export const onionMaterial = (hex: string) =>
  cached(
    `mat:pe:onion:${hex}`,
    () =>
      new THREE.MeshPhysicalMaterial({
        color: hex,
        roughness: 0.3,
        clearcoat: 0.6,
        clearcoatRoughness: 0.2,
        transmission: 0,
        sheen: 0.6,
        sheenColor: new THREE.Color('#ffffff'),
        side: THREE.DoubleSide,
      }),
  )
export const vertexMatte = () =>
  cached('mat:pe:vmatte', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 }))

/* ───────────────────────────── AJÍ DE GALLINA ───────────────────────────── */

const ajiPepper = (rnd: () => number): V3 => {
  const [x, z] = disc(rnd, 0, 0.32, 0.26, 0.06)
  return [x, 0.2 + rnd() * 0.06, z]
}

export function AjiDeGallina({ dish, quality }: { dish: Dish; quality: Quality }) {
  const shreds = useMemo(
    () =>
      scatter(401, 46, (rnd) => {
        const [x, z] = disc(rnd, 0, 0.3, 0.26, 0.06)
        return {
          p: [x, 0.17 + rnd() * 0.08, z],
          r: [(rnd() - 0.5) * 0.6, rnd() * 6, Math.PI / 2 + (rnd() - 0.5) * 0.6],
          s: [1.6, 2.6 + rnd() * 1.5, 1.6],
        }
      }),
    [],
  )
  const sauce = mixHex('#f0b928', dish.primary, 0.15)
  return (
    <group>
      <Plate kind="hondo" tone="azure" />
      {/* lechuga al fondo */}
      <mesh
        geometry={geo.lettuce()}
        material={sauceMaterial('#6aa431', 0.42, true)}
        position={[-0.5, 0.24, -0.38]}
        rotation={[-0.9, 0.55, 0.15]}
        castShadow
      />
      <Rice position={[-0.3, 0.03, 0.02]} r={0.33} h={0.31} seed={433} />
      {/* tiras de ají sobre el arroz */}
      <mesh
        geometry={swoosh('aji-strip-a', [[-0.44, 0.28, -0.04], [-0.33, 0.33, 0.02], [-0.22, 0.31, 0.12]], 0.022)}
        material={sauceMaterial('#e3502a', 0.2)}
        castShadow
      />
      <mesh
        geometry={swoosh('aji-strip-b', [[-0.4, 0.29, 0.1], [-0.3, 0.33, 0.12], [-0.2, 0.3, 0.02]], 0.02)}
        material={sauceMaterial('#e3502a', 0.2)}
        castShadow
      />
      {/* crema de ají amarillo con gallina deshilachada */}
      <mesh geometry={poolGeometry('aji', 0.48, 0.14, 41)} material={sauceMaterial(sauce, 0.2)} position={[0.24, 0.07, 0.08]} receiveShadow />
      <mesh
        geometry={blobGeometryCached()}
        material={sauceMaterial(sauce, 0.24)}
        position={[0.26, 0.08, 0.04]}
        scale={[1.2, 0.5, 1.05]}
        castShadow
        receiveShadow
      />
      <Scatter geometry={geo.grain()} material={sauceMaterial(mixHex(sauce, '#fff3c4', 0.35), 0.3)} items={shreds} />
      {/* papas sancochadas al fondo */}
      <mesh geometry={potatoGeometry('a')} material={matte('#ecd27a', 0.6)} position={[0.12, 0.22, -0.34]} scale={[1.15, 0.85, 0.9]} castShadow />
      <mesh geometry={potatoGeometry('b')} material={matte('#e6c867', 0.6)} position={[0.42, 0.2, -0.24]} scale={[0.95, 0.8, 0.85]} castShadow />
      <EggHalf position={[0.47, 0.26, 0.25]} rotation={[-0.55, -0.4, 0.1]} size={0.105} />
      <Olive position={[0.22, 0.28, 0.33]} color="#3a1626" />
      <Flakes seed={409} count={14} area={ajiPepper} color="#3a2414" />
      <Tumbler position={TUMBLER_HONDO} liquid="#3a0a2c" quality={quality} />
    </group>
  )
}

export const blobGeometryCached = () =>
  cached('geo:pe:ajimound', () => {
    const g = new THREE.IcosahedronGeometry(0.3, 22)
    const pos = g.attributes.position
    const v = new THREE.Vector3()
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i)
      const n = v.clone().normalize()
      const d = fbm(n.x * 2.6, n.y * 2.6, n.z * 2.6, 4) * 0.5
      v.copy(n).multiplyScalar(0.3 * (1 + d))
      if (v.y < 0) v.y *= 0.2
      pos.setXYZ(i, v.x, v.y, v.z)
    }
    g.computeVertexNormals()
    return g
  })

export const potatoGeometry = (key: string) =>
  cached(`geo:pe:potato:${key}`, () => {
    const g = new THREE.IcosahedronGeometry(0.13, 12)
    const pos = g.attributes.position
    const v = new THREE.Vector3()
    const ph = key === 'a' ? 0.5 : 2.4
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i)
      const n = v.clone().normalize()
      v.copy(n).multiplyScalar(0.13 * (1 + lumps(n.x, n.y, n.z, 4, ph) * 0.12))
      if (v.y < -0.02) v.y = -0.02 // cara cortada plana
      pos.setXYZ(i, v.x, v.y, v.z)
    }
    g.computeVertexNormals()
    return g
  })
