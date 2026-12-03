import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three-stdlib'

/* ──────────────────────────────────────────────────────────────────────────
 *  Recursos 3D compartidos (geometrías, materiales y texturas Canvas 2D).
 *  Todo se cachea por clave: N platos reutilizan la misma memoria de GPU.
 *  `disposeAll()` libera todo al desmontar el Canvas.
 * ────────────────────────────────────────────────────────────────────────── */

type Disposable = { dispose: () => void }
const cache = new Map<string, Disposable>()

function memo<T extends Disposable>(key: string, factory: () => T): T {
  let v = cache.get(key) as T | undefined
  if (!v) {
    v = factory()
    cache.set(key, v)
  }
  return v
}

export function disposeAll() {
  cache.forEach((v) => v.dispose())
  cache.clear()
}

/* ─────────────────────────────── Utilidades ─────────────────────────────── */

export function seeded(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/** Tubo con radio variable a lo largo de una curva (+ color por vértice opcional). */
function taperedTube(
  curve: THREE.Curve<THREE.Vector3>,
  segments: number,
  radial: number,
  radius: (t: number) => number,
  color?: (t: number, normal: THREE.Vector3, pos: THREE.Vector3, out: THREE.Color) => void,
) {
  const frames = curve.computeFrenetFrames(segments, false)
  const positions: number[] = []
  const normals: number[] = []
  const uvs: number[] = []
  const colors: number[] = []
  const indices: number[] = []
  const P = new THREE.Vector3()
  const n = new THREE.Vector3()
  const v = new THREE.Vector3()
  const c = new THREE.Color()
  for (let i = 0; i <= segments; i++) {
    const t = i / segments
    curve.getPointAt(t, P)
    const N = frames.normals[i]
    const B = frames.binormals[i]
    const r = radius(t)
    for (let j = 0; j <= radial; j++) {
      const a = (j / radial) * Math.PI * 2
      const sin = Math.sin(a)
      const cos = -Math.cos(a)
      n.set(cos * N.x + sin * B.x, cos * N.y + sin * B.y, cos * N.z + sin * B.z).normalize()
      v.copy(P).addScaledVector(n, r)
      positions.push(v.x, v.y, v.z)
      normals.push(n.x, n.y, n.z)
      uvs.push(t, j / radial)
      if (color) {
        color(t, n, v, c)
        colors.push(c.r, c.g, c.b)
      }
    }
  }
  for (let i = 1; i <= segments; i++) {
    for (let j = 1; j <= radial; j++) {
      const a = (radial + 1) * (i - 1) + (j - 1)
      const b = (radial + 1) * i + (j - 1)
      const cc = (radial + 1) * i + j
      const d = (radial + 1) * (i - 1) + j
      indices.push(a, b, d, b, cc, d)
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  if (color) g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  g.setIndex(indices)
  return { geometry: g, frames }
}

function lathe(profile: [number, number][], segments = 96, smoothPoints = 80) {
  const spline = new THREE.SplineCurve(profile.map(([x, y]) => new THREE.Vector2(x, y)))
  const pts = spline.getPoints(smoothPoints).map((p) => new THREE.Vector2(Math.max(0, p.x), p.y))
  const g = new THREE.LatheGeometry(pts, segments)
  g.computeVertexNormals()
  return g
}

/* ───────────────────────────── Texturas Canvas 2D ───────────────────────────── */

function canvas(w: number, h: number) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return [c, c.getContext('2d')!] as const
}

/** Tonos de vajilla disponibles. */
export type CeramicTone = 'bone' | 'charcoal' | 'porcelain' | 'striped' | 'azure'

const CERAMIC_PALETTES: Record<CeramicTone, { stops: [number, string][]; speck: (r: () => number) => string; specks: number }> = {
  bone: {
    stops: [[0, '#ece6da'], [0.5, '#e6dfd1'], [0.56, '#d3c6b1'], [0.62, '#c2b199'], [1, '#b3a188']],
    speck: (r) => `rgba(${90 + r() * 40},${70 + r() * 30},${50 + r() * 20},${0.05 + r() * 0.12})`,
    specks: 700,
  },
  charcoal: {
    stops: [[0, '#2a2622'], [0.52, '#1d1a17'], [0.6, '#4a3f35'], [0.66, '#3a322b'], [1, '#191613']],
    speck: (r) => `rgba(${150 + r() * 60},${130 + r() * 50},${110 + r() * 40},${0.08 + r() * 0.18})`,
    specks: 2600,
  },
  porcelain: {
    stops: [[0, '#f7f5f1'], [0.55, '#f2efe9'], [0.62, '#ebe7e0'], [1, '#dcd6cd']],
    speck: (r) => `rgba(120,110,100,${0.04 + r() * 0.06})`,
    specks: 400,
  },
  striped: {
    stops: [[0, '#2c3439'], [0.5, '#262d31'], [0.58, '#5b4a3c'], [0.66, '#46392e'], [1, '#33291f']],
    speck: (r) => `rgba(${170 + r() * 50},${170 + r() * 50},${160 + r() * 40},${0.05 + r() * 0.12})`,
    specks: 1800,
  },
  azure: {
    stops: [[0, '#a9bfcd'], [0.5, '#93adbf'], [0.57, '#7f5a3e'], [0.64, '#6b4630'], [0.7, '#b99878'], [1, '#a5876a']],
    speck: (r) => `rgba(${40 + r() * 40},${50 + r() * 40},${60 + r() * 40},${0.08 + r() * 0.2})`,
    specks: 2200,
  },
}

/** Mapa de color de cerámica artesanal: moteado + borde esmaltado (por coordenada v del torno). */
function ceramicColorMap(tone: CeramicTone) {
  return memo(`tex:ceramic:${tone}`, () => {
    const [c, ctx] = canvas(512, 512)
    const pal = CERAMIC_PALETTES[tone]
    const g = ctx.createLinearGradient(0, 512, 0, 0)
    // v=0 (abajo del canvas) = centro del plato → v=1 = base exterior
    pal.stops.forEach(([o, col]) => g.addColorStop(o, col))
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 512, 512)
    if (tone === 'striped') {
      // estrías radiales del esmalte (líneas a lo largo de u = alrededor del plato)
      for (let i = 0; i < 96; i++) {
        const x = (i / 96) * 512
        const lg = ctx.createLinearGradient(0, 512, 0, 230)
        lg.addColorStop(0, 'rgba(160,175,180,0)')
        lg.addColorStop(0.35, 'rgba(160,175,180,0.35)')
        lg.addColorStop(1, 'rgba(160,175,180,0.12)')
        ctx.fillStyle = lg
        ctx.fillRect(x, 230, 2.2, 282)
      }
    }
    const rnd = seeded(tone.length * 7 + 3)
    for (let i = 0; i < pal.specks; i++) {
      ctx.fillStyle = pal.speck(rnd)
      ctx.beginPath()
      ctx.arc(rnd() * 512, rnd() * 512, rnd() * 1.6 + 0.3, 0, Math.PI * 2)
      ctx.fill()
    }
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    t.anisotropy = 4
    return t
  })
}

/** Rugosidad variable: interior esmaltado (brillante) → borde exterior mate. */
function ceramicRoughnessMap() {
  return memo('tex:ceramic:rough', () => {
    const [c, ctx] = canvas(8, 256)
    const g = ctx.createLinearGradient(0, 256, 0, 0)
    g.addColorStop(0, '#2e2e2e') // ~0.18 interior esmaltado
    g.addColorStop(0.5, '#3a3a3a')
    g.addColorStop(0.62, '#8a8a8a') // borde
    g.addColorStop(0.72, '#d0d0d0') // exterior mate ~0.85
    g.addColorStop(1, '#e0e0e0')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 8, 256)
    const t = new THREE.CanvasTexture(c)
    return t
  })
}

/** Ruido de piedra para el pedestal / mesa. */
function stoneRoughnessMap() {
  return memo('tex:stone:rough', () => {
    const [c, ctx] = canvas(256, 256)
    ctx.fillStyle = '#b8b8b8'
    ctx.fillRect(0, 0, 256, 256)
    const rnd = seeded(3)
    for (let i = 0; i < 1800; i++) {
      const v = Math.floor(120 + rnd() * 120)
      ctx.fillStyle = `rgb(${v},${v},${v})`
      ctx.globalAlpha = 0.35
      ctx.fillRect(rnd() * 256, rnd() * 256, rnd() * 3 + 1, rnd() * 3 + 1)
    }
    const t = new THREE.CanvasTexture(c)
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    t.repeat.set(3, 1)
    return t
  })
}

const BRAND_ACCENT = '#e0a56b'

/** Cartela del pedestal: nombre + categoría + precio, generada en Canvas 2D. */
export function createLabelTexture(): { texture: THREE.CanvasTexture; draw: (d: LabelData) => void } {
  const [c, ctx] = canvas(1024, 300)
  const texture = new THREE.CanvasTexture(c)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 8
  const draw = (d: LabelData) => {
    ctx.clearRect(0, 0, 1024, 300)
    // placa
    const r = 26
    ctx.beginPath()
    ctx.roundRect(8, 8, 1008, 284, r)
    const g = ctx.createLinearGradient(0, 0, 0, 300)
    g.addColorStop(0, 'rgba(26,22,19,0.96)')
    g.addColorStop(1, 'rgba(12,10,9,0.96)')
    ctx.fillStyle = g
    ctx.fill()
    ctx.lineWidth = 3
    ctx.strokeStyle = BRAND_ACCENT
    ctx.globalAlpha = 0.7
    ctx.stroke()
    ctx.globalAlpha = 1
    // nombre
    ctx.fillStyle = '#f4ede3'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    let size = 108
    ctx.font = `600 ${size}px "Cormorant Garamond", Georgia, serif`
    while (ctx.measureText(d.name).width > 930 && size > 40) {
      size -= 4
      ctx.font = `600 ${size}px "Cormorant Garamond", Georgia, serif`
    }
    ctx.fillText(d.name, 512, 128)
    // sub-línea
    ctx.font = '500 34px "Space Grotesk", system-ui, sans-serif'
    ctx.fillStyle = BRAND_ACCENT
    const sub = `${d.category}   ·   ${d.price}`
    ;(ctx as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = '6px'
    ctx.fillText(sub, 512, 226)
    ;(ctx as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = '0px'
    texture.needsUpdate = true
  }
  return { texture, draw }
}

export interface LabelData {
  name: string
  category: string
  price: string
  secondary: string
}

/** Tipografía monumental detrás del plato (hero). */
/** Primera palabra del título del hero, que vive en 3D DETRÁS del plato ("FUEGO,"). */
export const BACK_TEXT_ASPECT = 4
export function backTextTexture() {
  return memo('tex:backtext', () => {
    const W = 3072
    const H = W / BACK_TEXT_ASPECT
    const [c, ctx] = canvas(W, H)
    const texture = new THREE.CanvasTexture(c)
    texture.colorSpace = THREE.SRGBColorSpace
    texture.anisotropy = 8
    const draw = () => {
      ctx.clearRect(0, 0, W, H)
      ctx.fillStyle = '#ffffff'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'alphabetic'
      let size = 800
      ctx.font = `600 ${size}px "Cormorant Garamond", Georgia, serif`
      ;(ctx as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = '-6px'
      while (ctx.measureText('HONG KONG,').width > W * 0.94 && size > 200) {
        size -= 10
        ctx.font = `600 ${size}px "Cormorant Garamond", Georgia, serif`
      }
      // la línea base queda a ~83% de la altura: las mayúsculas ocupan el centro del plano.
      // Colores ya "horneados" (por debajo del umbral de bloom): hueso + coma en acento de marca.
      const full = ctx.measureText('HONG KONG,').width
      const word = ctx.measureText('HONG KONG').width
      const x0 = (W - full) / 2
      ctx.textAlign = 'left'
      ctx.fillStyle = '#c4bcb1'
      ctx.fillText('HONG KONG', x0, H * 0.83)
      ctx.fillStyle = '#c08a55'
      ctx.fillText(',', x0 + word, H * 0.83)
      texture.needsUpdate = true
    }
    draw()
    document.fonts?.ready.then(() => {
      document.fonts.load('600 120px "Cormorant Garamond"').then(draw, draw)
    })
    return texture
  })
}

/* ─────────────────────────────── Geometrías ─────────────────────────────── */

export const PLATE_PROFILES = {
  // plato llano de gres: pozo plano, escalón marcado, ala ancha y labio redondeado
  llano: [
    [0.0, 0.045],
    [0.5, 0.045],
    [0.7, 0.05],
    [0.77, 0.075],
    [0.82, 0.122],
    [0.9, 0.148],
    [1.05, 0.168],
    [1.17, 0.186],
    [1.222, 0.202],
    [1.24, 0.19],
    [1.215, 0.162],
    [1.05, 0.11],
    [0.84, 0.04],
    [0.62, 0.0],
    [0.58, -0.04],
    [0.5, -0.045],
    [0.0, -0.045],
  ],
  // plato hondo: cuenco interior para líquidos
  hondo: [
    [0.0, 0.02],
    [0.42, 0.025],
    [0.72, 0.08],
    [0.88, 0.2],
    [0.96, 0.31],
    [1.18, 0.35],
    [1.22, 0.33],
    [1.12, 0.29],
    [0.92, 0.19],
    [0.74, 0.04],
    [0.55, -0.04],
    [0.0, -0.045],
  ],
} as const satisfies Record<string, readonly (readonly [number, number])[]>

export type PlateKind = keyof typeof PLATE_PROFILES

export function plateGeometry(kind: PlateKind) {
  return memo(`geo:plate:${kind}`, () =>
    lathe(PLATE_PROFILES[kind].map(([x, y]) => [x, y] as [number, number]), 128, 120),
  )
}

/** Tentáculo con conicidad, marcas de parrilla y color por vértice. */
export function tentacle(variant: 0 | 1) {
  const key = `geo:tentacle:${variant}`
  const cached = cache.get(key) as (THREE.BufferGeometry & { userData: { suckers: THREE.Matrix4[] } }) | undefined
  if (cached) return cached
  const pts: THREE.Vector3[] = []
  const a0 = variant === 0 ? Math.PI * 0.92 : -Math.PI * 0.18
  const cx = variant === 0 ? 0.12 : -0.12
  const cz = variant === 0 ? 0.02 : 0.08
  const sweep = variant === 0 ? 4.6 : 4.1
  const R = variant === 0 ? 0.66 : 0.5
  for (let i = 0; i <= 14; i++) {
    const t = i / 14
    const ang = a0 + t * sweep * (variant === 0 ? -1 : 1)
    const r = R * (1 - 0.84 * t) + 0.03
    pts.push(
      new THREE.Vector3(
        Math.cos(ang) * r + cx,
        0.17 + 0.11 * Math.sin(t * Math.PI) + (variant === 0 ? 0.06 : 0) + t * 0.05,
        Math.sin(ang) * r + cz,
      ),
    )
  }
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal')
  const rMax = variant === 0 ? 0.118 : 0.095
  const radius = (t: number) => rMax * smoothstep(0, 0.05, t) * (1 - 0.9 * Math.pow(t, 0.75)) + 0.005
  const flesh = new THREE.Color('#8a3a2c')
  const under = new THREE.Color('#d9a08a')
  const char = new THREE.Color('#1c0d09')
  const ember = new THREE.Color('#b4502e')
  const { geometry, frames } = taperedTube(curve, 180, 28, radius, (t, n, p, out) => {
    out.copy(flesh)
    const up = n.y
    out.lerp(under, smoothstep(0.1, -0.7, up) * 0.85)
    const stripe = Math.abs(Math.sin((p.x * 0.8 + p.z) * 19)) < 0.32 ? 1 : 0
    const charAmt = smoothstep(0.1, 0.75, up) * (0.45 + 0.55 * stripe)
    out.lerp(char, charAmt * 0.9)
    out.lerp(ember, smoothstep(0.85, 1, t) * 0.3)
  })
  // ventosas en la cara interior de la curva
  const suckers: THREE.Matrix4[] = []
  const P = new THREE.Vector3()
  const q = new THREE.Quaternion()
  const s = new THREE.Vector3()
  const dir = new THREE.Vector3()
  const segs = 180
  for (let k = 0; k < 34; k++) {
    const t = 0.08 + (k / 34) * 0.86
    const idx = Math.round(t * segs)
    curve.getPointAt(t, P)
    const side = k % 2 === 0 ? 0.42 : -0.42
    const N = frames.normals[idx]
    const B = frames.binormals[idx]
    dir.copy(N).multiplyScalar(Math.cos(side)).addScaledVector(B, Math.sin(side)).normalize()
    const r = radius(t)
    const pos = P.clone().addScaledVector(dir, r * 0.86)
    q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir)
    const sc = r * 0.42
    s.set(sc, sc * 0.5, sc)
    suckers.push(new THREE.Matrix4().compose(pos, q, s))
  }
  geometry.userData.suckers = suckers
  cache.set(key, geometry)
  return geometry as THREE.BufferGeometry & { userData: { suckers: THREE.Matrix4[] } }
}

/** Trazo de salsa (swoosh) cónico a lo largo de una curva plana. */
export function swoosh(key: string, points: [number, number, number][], rMax: number) {
  return memo(`geo:swoosh:${key}`, () => {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)))
    const { geometry } = taperedTube(
      curve,
      96,
      16,
      (t) => rMax * Math.sin(Math.PI * Math.pow(t, 0.75)) * (1 - 0.35 * t) + 0.002,
    )
    geometry.scale(1, 0.32, 1)
    return geometry
  })
}

/** Charco de salsa/líquido de borde orgánico. */
export function poolGeometry(key: string, radius: number, wobble: number, seed: number) {
  return memo(`geo:pool:${key}`, () => {
    const rnd = seeded(seed)
    const shape = new THREE.Shape()
    const n = 48
    const ph = [rnd() * 6, rnd() * 6, rnd() * 6]
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2
      const r =
        radius *
        (1 +
          wobble * (Math.sin(a * 3 + ph[0]) * 0.5 + Math.sin(a * 5 + ph[1]) * 0.3 + Math.sin(a * 8 + ph[2]) * 0.2))
      const x = Math.cos(a) * r
      const y = Math.sin(a) * r
      if (i === 0) shape.moveTo(x, y)
      else shape.lineTo(x, y)
    }
    const g = new THREE.ExtrudeGeometry(shape, {
      depth: 0.006,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.02,
      bevelSegments: 4,
      curveSegments: 48,
    })
    g.rotateX(-Math.PI / 2)
    return g
  })
}

export function fishSliceGeometry() {
  return memo('geo:fishslice', () => {
    const s = new THREE.Shape()
    s.moveTo(-0.26, 0)
    s.bezierCurveTo(-0.2, 0.11, 0.14, 0.13, 0.27, 0.03)
    s.bezierCurveTo(0.29, 0.0, 0.28, -0.04, 0.24, -0.05)
    s.bezierCurveTo(0.1, -0.1, -0.18, -0.08, -0.26, 0)
    const g = new THREE.ExtrudeGeometry(s, {
      depth: 0.035,
      bevelEnabled: true,
      bevelThickness: 0.018,
      bevelSize: 0.018,
      bevelSegments: 4,
      curveSegments: 24,
    })
    g.rotateX(-Math.PI / 2)
    g.computeVertexNormals()
    // degradado nacarado → borde rosado
    const pos = g.attributes.position
    const col: number[] = []
    const a = new THREE.Color('#f4ebe3')
    const b = new THREE.Color('#e8b9ad')
    const c = new THREE.Color()
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i)
      c.copy(a).lerp(b, smoothstep(0.1, 0.28, Math.abs(x)) * 0.8)
      col.push(c.r, c.g, c.b)
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
    return g
  })
}

export function steakSliceGeometry() {
  return memo('geo:steakslice', () => {
    const w = 0.11
    const h = 0.22
    const l = 0.5
    const g = new RoundedBoxGeometry(w, h, l, 3, 0.03) as unknown as THREE.BufferGeometry
    const pos = g.attributes.position
    const nor = g.attributes.normal
    const col: number[] = []
    const pink = new THREE.Color('#c2464f')
    const rose = new THREE.Color('#a8343a')
    const crust = new THREE.Color('#3a1a10')
    const char = new THREE.Color('#150906')
    const c = new THREE.Color()
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i)
      const y = pos.getY(i)
      const z = pos.getZ(i)
      const nx = Math.abs(nor.getX(i))
      const edge = Math.max(Math.abs(y) / (h / 2), Math.abs(z) / (l / 2))
      if (nx > 0.7) {
        c.copy(pink).lerp(rose, smoothstep(0.3, 0.7, edge)).lerp(crust, smoothstep(0.78, 0.96, edge))
      } else {
        const stripe = Math.abs(Math.sin((z * 1.0 + x * 0.4) * 34)) < 0.28 ? 1 : 0
        c.copy(crust).lerp(char, 0.35 + stripe * 0.55)
      }
      col.push(c.r, c.g, c.b)
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
    return g
  })
}

export function blobGeometry(key: string, radius: number, amp: number, seed: number) {
  return memo(`geo:blob:${key}`, () => {
    const g = new THREE.IcosahedronGeometry(radius, 5)
    const pos = g.attributes.position
    const v = new THREE.Vector3()
    const rnd = seeded(seed)
    const f = [rnd() * 3 + 2, rnd() * 3 + 3, rnd() * 4 + 5]
    const ph = [rnd() * 6, rnd() * 6, rnd() * 6]
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i)
      const n = v.clone().normalize()
      const d =
        Math.sin(n.x * f[0] + ph[0]) * Math.sin(n.z * f[1] + ph[1]) * 0.6 + Math.sin(n.y * f[2] + ph[2]) * 0.4
      v.copy(n).multiplyScalar(radius * (1 + amp * d))
      if (v.y < 0) v.y *= 0.25
      pos.setXYZ(i, v.x, v.y, v.z)
    }
    g.computeVertexNormals()
    return g
  })
}

export function domeGeometry() {
  return memo('geo:dome', () =>
    lathe(
      [
        [0.0, 0.42],
        [0.14, 0.41],
        [0.27, 0.35],
        [0.35, 0.24],
        [0.385, 0.12],
        [0.39, 0.03],
        [0.36, 0.0],
        [0.0, 0.0],
      ],
      96,
      80,
    ),
  )
}

/** Copita de maridaje (cristal) y su líquido. */
export function tumblerGeometry() {
  return memo('geo:tumbler', () =>
    lathe(
      [
        [0.0, 0.0],
        [0.12, 0.0],
        [0.135, 0.02],
        [0.15, 0.3],
        [0.155, 0.36],
        [0.14, 0.36],
        [0.134, 0.3],
        [0.118, 0.045],
        [0.0, 0.045],
      ],
      64,
      60,
    ),
  )
}
export function tumblerLiquidGeometry() {
  return memo('geo:tumbler:liquid', () =>
    lathe(
      [
        [0.0, 0.05],
        [0.116, 0.05],
        [0.126, 0.2],
        [0.0, 0.2],
      ],
      48,
      24,
    ),
  )
}

/** Copa coupé para cócteles. */
export function coupeGeometry() {
  return memo('geo:coupe', () =>
    lathe(
      [
        [0.0, 0.0],
        [0.22, 0.0],
        [0.24, 0.015],
        [0.05, 0.035],
        [0.025, 0.08],
        [0.022, 0.42],
        [0.05, 0.48],
        [0.22, 0.56],
        [0.34, 0.66],
        [0.36, 0.7],
        [0.345, 0.7],
        [0.32, 0.66],
        [0.2, 0.575],
        [0.04, 0.5],
        [0.0, 0.5],
      ],
      96,
      120,
    ),
  )
}
export function coupeLiquidGeometry() {
  return memo('geo:coupe:liquid', () =>
    lathe(
      [
        [0.0, 0.505],
        [0.06, 0.508],
        [0.2, 0.58],
        [0.3, 0.645],
        [0.0, 0.645],
      ],
      64,
      40,
    ),
  )
}

export const shared = {
  sphere: () => memo('geo:sphere', () => new THREE.SphereGeometry(1, 24, 16)),
  lowSphere: () => memo('geo:lowsphere', () => new THREE.SphereGeometry(1, 10, 8)),
  flake: () => memo('geo:flake', () => new THREE.TetrahedronGeometry(1, 0)),
  crumb: () => memo('geo:crumb', () => new THREE.DodecahedronGeometry(1, 0)),
  leaf: () =>
    memo('geo:leaf', () => {
      const s = new THREE.Shape()
      s.moveTo(0, 0)
      s.quadraticCurveTo(0.05, 0.05, 0, 0.12)
      s.quadraticCurveTo(-0.05, 0.05, 0, 0)
      const g = new THREE.ShapeGeometry(s, 8)
      return g
    }),
  onion: () => memo('geo:onion', () => new THREE.TorusGeometry(0.11, 0.012, 8, 32, Math.PI * 1.25)),
  spoonBowl: () =>
    memo('geo:spoonbowl', () => {
      const g = new THREE.SphereGeometry(0.1, 32, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2)
      g.scale(1, 0.38, 1.45)
      return g
    }),
  spoonHandle: () => memo('geo:spoonhandle', () => new THREE.CapsuleGeometry(0.014, 0.52, 6, 12)),
  pedestal: () => memo('geo:pedestal', () => new THREE.CylinderGeometry(1.15, 1.26, 0.5, 96, 1)),
  pedestalRing: () => memo('geo:pedestalring', () => new THREE.TorusGeometry(1.16, 0.0075, 8, 128)),
  halo: () => memo('geo:halo', () => new THREE.TorusGeometry(0.95, 0.035, 16, 160)),
  haloDisc: () => memo('geo:halodisc', () => new THREE.CylinderGeometry(0.9, 0.98, 0.08, 96)),
  peel: () =>
    memo('geo:peel', () => {
      const pts: THREE.Vector3[] = []
      for (let i = 0; i <= 20; i++) {
        const t = i / 20
        pts.push(new THREE.Vector3(Math.cos(t * 9) * 0.05, t * 0.32, Math.sin(t * 9) * 0.05))
      }
      return taperedTube(new THREE.CatmullRomCurve3(pts), 80, 10, (t) => 0.016 * (1 - 0.5 * t) + 0.004).geometry
    }),
  plane: () => memo('geo:plane', () => new THREE.PlaneGeometry(1, 1)),
}

/* ─────────────────────────────── Materiales PBR ─────────────────────────────── */

export type Quality = 'ULTRA' | 'ECO'

export function ceramicMaterial(tone: CeramicTone) {
  return memo(`mat:ceramic:${tone}`, () => {
    const rough = ceramicRoughnessMap()
    return new THREE.MeshPhysicalMaterial({
      map: ceramicColorMap(tone),
      roughness: 1,
      roughnessMap: rough,
      metalness: 0,
      clearcoat: tone === 'porcelain' ? 0.6 : tone === 'azure' ? 0.45 : 0.3,
      clearcoatRoughness: 1,
      clearcoatRoughnessMap: rough,
      envMapIntensity: 0.9,
    })
  })
}

export function octopusMaterial() {
  return memo(
    'mat:octopus',
    () =>
      new THREE.MeshPhysicalMaterial({
        vertexColors: true,
        roughness: 0.48,
        clearcoat: 0.9,
        clearcoatRoughness: 0.12,
        envMapIntensity: 1.1,
      }),
  )
}

/** Glaseados / salsas / emulsiones — clearcoat 0.9, clearcoatRoughness 0.12. */
export function sauceMaterial(hex: string, roughness = 0.22, doubleSide = false) {
  return memo(
    `mat:sauce:${hex}:${roughness}:${doubleSide}`,
    () =>
      new THREE.MeshPhysicalMaterial({
        color: hex,
        roughness,
        clearcoat: 0.9,
        clearcoatRoughness: 0.12,
        specularIntensity: 1,
        envMapIntensity: 1.25,
        side: doubleSide ? THREE.DoubleSide : THREE.FrontSide,
      }),
  )
}

export function matte(hex: string, roughness = 0.7, extra: THREE.MeshStandardMaterialParameters = {}) {
  return memo(`mat:matte:${hex}:${roughness}:${JSON.stringify(extra)}`, () => {
    return new THREE.MeshStandardMaterial({ color: hex, roughness, ...extra })
  })
}

export function vertexMaterial(key: string, roughness: number, clearcoat: number) {
  return memo(
    `mat:vertex:${key}`,
    () =>
      new THREE.MeshPhysicalMaterial({
        vertexColors: true,
        roughness,
        clearcoat,
        clearcoatRoughness: 0.2,
        sheen: 0.4,
        sheenColor: new THREE.Color('#ffe9de'),
        sheenRoughness: 0.6,
      }),
  )
}

export function metalMaterial(hex = '#c9a46a', roughness = 0.24) {
  return memo(
    `mat:metal:${hex}:${roughness}`,
    () => new THREE.MeshStandardMaterial({ color: hex, metalness: 1, roughness, envMapIntensity: 1.4 }),
  )
}

/** Cristal: transmisión física en ULTRA, transparencia simple en ECO (sin artefactos). */
export function glassMaterial(quality: Quality) {
  return memo(`mat:glass:${quality}`, () =>
    quality === 'ULTRA'
      ? new THREE.MeshPhysicalMaterial({
          color: '#ffffff',
          metalness: 0,
          roughness: 0.04,
          transmission: 1,
          thickness: 0.08,
          ior: 1.5,
          clearcoat: 1,
          clearcoatRoughness: 0.04,
          envMapIntensity: 1.6,
          specularIntensity: 1,
          side: THREE.DoubleSide,
        })
      : new THREE.MeshPhysicalMaterial({
          color: '#ffffff',
          roughness: 0.05,
          metalness: 0,
          transparent: true,
          opacity: 0.22,
          clearcoat: 1,
          envMapIntensity: 1.8,
          depthWrite: false,
          side: THREE.DoubleSide,
        }),
  )
}

export function stoneMaterial() {
  return memo(
    'mat:stone',
    () =>
      new THREE.MeshStandardMaterial({
        color: '#14110f',
        roughness: 0.82,
        roughnessMap: stoneRoughnessMap(),
        metalness: 0.08,
        envMapIntensity: 0.6,
      }),
  )
}

/** Acceso al caché de recursos para módulos de platos. */
export const cached = memo
