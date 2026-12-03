import { useMemo } from 'react'
import * as THREE from 'three'
import type { Dish } from '../../data/dishes'
import { cached, glassMaterial, matte, metalMaterial, sauceMaterial, shared, type Quality } from '../resources'
import { ceramicMaterial } from '../resources'
import { Lime, Scatter, mixHex, scatter, type Placement } from './parts'
import { geo } from '../PeruvianDishes'

/* ──────────────────────────────────────────────────────────────────────────
 *  Bebidas de Hong Kong en 3D: jugos, infusiones, jarras de 1 L, cervezas,
 *  gaseosas, vinos, frozen y sours. Cristal con transmisión en ULTRA.
 *  Las botellas llevan etiquetas lisas (sin logotipos de marca).
 * ────────────────────────────────────────────────────────────────────────── */

type Props = { dish: Dish; quality: Quality }
type Profile = [number, number][]

const lathe = (key: string, pts: Profile, seg = 72) =>
  cached(`geo:hk:lathe:${key}`, () => {
    const g = new THREE.LatheGeometry(new THREE.SplineCurve(pts.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(90), seg)
    g.computeVertexNormals()
    return g
  })

/** Perfil de pared de un vaso: radio exterior en función de la altura. */
function wallProfile(r0: number, r1: number, h: number, wall = 0.012, base = 0.04): Profile {
  return [
    [0, 0],
    [r0, 0],
    [r0 + 0.01, 0.015],
    [r1, h],
    [r1 - wall, h],
    [r0 - wall + 0.005, base],
    [0, base],
  ]
}
function liquidProfile(r0: number, r1: number, h: number, level: number, wall = 0.014, base = 0.045): Profile {
  const rt = r0 + (r1 - r0) * level
  return [
    [0, base],
    [r0 - wall, base],
    [rt - wall, h * level],
    [0, h * level],
  ]
}

const Coaster = ({ r = 0.62 }: { r?: number }) => (
  <mesh geometry={shared.haloDisc()} material={coasterMaterial()} scale={[r / 0.94, 0.4, r / 0.94]} position={[0, -0.015, 0]} receiveShadow castShadow />
)
const coasterMaterial = () => cached('mat:hk:coaster', () => new THREE.MeshStandardMaterial({ color: '#2a1d15', roughness: 0.7, metalness: 0.05 }))

function Glass({
  id,
  r0,
  r1,
  h,
  level,
  liquid,
  quality,
  position = [0, 0, 0],
  foam,
}: {
  id: string
  r0: number
  r1: number
  h: number
  level: number
  liquid: string
  quality: Quality
  position?: [number, number, number]
  foam?: string
}) {
  const lp = liquidProfile(r0, r1, h, level)
  const top = h * level
  const rTop = r0 + (r1 - r0) * level - 0.014
  return (
    <group position={position}>
      <mesh geometry={lathe(`liq:${id}:${level}`, lp)} material={sauceMaterial(liquid, 0.06)} />
      {foam && <mesh geometry={lathe(`foam:${id}:${level}`, [[0, top - 0.005], [rTop, top - 0.005], [rTop * 0.98, top + 0.05], [rTop * 0.6, top + 0.07], [0, top + 0.075]])} material={matte(foam, 0.85)} />}
      <mesh geometry={lathe(`glass:${id}`, wallProfile(r0, r1, h))} material={glassMaterial(quality)} renderOrder={2} castShadow />
    </group>
  )
}

function Straw({ color, position, rotation, length = 0.9 }: { color: string; position: [number, number, number]; rotation: [number, number, number]; length?: number }) {
  return <mesh geometry={shared.spoonHandle()} material={sauceMaterial(color, 0.3)} position={position} rotation={rotation} scale={[0.85, length / 0.55, 0.85]} castShadow />
}

function Ice({ count, r, y, h, seed }: { count: number; r: number; y: number; h: number; seed: number }) {
  const items = useMemo(
    () =>
      scatter(seed, count, (rnd) => {
        const a = rnd() * Math.PI * 2
        const rr = rnd() * r
        return { p: [Math.cos(a) * rr, y + rnd() * h, Math.sin(a) * rr], r: [rnd() * 6, rnd() * 6, rnd() * 6], s: [1, 1, 1] }
      }),
    [count, r, y, h, seed],
  )
  return <Scatter geometry={iceGeometry()} material={iceMaterial()} items={items} />
}
const iceGeometry = () => cached('geo:hk:ice', () => new THREE.BoxGeometry(0.07, 0.07, 0.07))
const iceMaterial = () =>
  cached('mat:hk:ice', () => new THREE.MeshPhysicalMaterial({ color: '#f4fbff', roughness: 0.1, transparent: true, opacity: 0.45, clearcoat: 1, depthWrite: false }))

/** Rodaja de fruta en el borde del vaso. */
function RimFruit({ color, position, rotation }: { color: string; position: [number, number, number]; rotation: [number, number, number] }) {
  return (
    <group position={position} rotation={rotation}>
      <mesh geometry={shared.plane()} material={fruitMaterial(color)} scale={[0.2, 0.2, 1]} />
    </group>
  )
}
const fruitMaterial = (hex: string) =>
  cached(`mat:hk:fruit:${hex}`, () => {
    const c = document.createElement('canvas')
    c.width = c.height = 128
    const ctx = c.getContext('2d')!
    ctx.beginPath()
    ctx.arc(64, 64, 62, Math.PI, 0)
    ctx.closePath()
    ctx.fillStyle = mixHex(hex, '#3a2a10', 0.25)
    ctx.fill()
    ctx.beginPath()
    ctx.arc(64, 64, 54, Math.PI, 0)
    ctx.closePath()
    ctx.fillStyle = mixHex(hex, '#ffffff', 0.25)
    ctx.fill()
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'
    for (let i = 0; i < 7; i++) {
      const a = Math.PI + (i / 6) * Math.PI
      ctx.beginPath()
      ctx.moveTo(64, 64)
      ctx.lineTo(64 + Math.cos(a) * 52, 64 + Math.sin(a) * 52)
      ctx.stroke()
    }
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    return new THREE.MeshStandardMaterial({ map: t, transparent: true, side: THREE.DoubleSide, roughness: 0.4, alphaTest: 0.2 })
  })

/* ───────────────────────────── Presentaciones ───────────────────────────── */

export function Jugo({ dish, quality }: Props) {
  const creamy = /leche|especial/i.test(dish.name)
  return (
    <group>
      <Coaster />
      <Glass id="jugo" r0={0.17} r1={0.23} h={0.95} level={0.86} liquid={dish.primary} quality={quality} foam={creamy ? mixHex(dish.primary, '#ffffff', 0.55) : mixHex(dish.primary, '#fff6e0', 0.6)} />
      <Straw color={dish.secondary} position={[0.07, 0.85, 0.02]} rotation={[0.1, 0, -0.22]} />
      <RimFruit color={dish.secondary} position={[-0.19, 0.93, 0.08]} rotation={[0, 0.8, 0]} />
      <Lime position={[0.38, 0.03, 0.28]} rotation={[0.2, 0, 0.1]} scale={0.9} />
    </group>
  )
}

export function Taza({ dish }: Props) {
  const tea = /té|manzanilla|anís/i.test(dish.name)
  return (
    <group>
      <mesh geometry={lathe('saucer', [[0, 0], [0.42, 0.0], [0.5, 0.03], [0.55, 0.07], [0.54, 0.08], [0.46, 0.05], [0.2, 0.035], [0, 0.035]])} material={ceramicMaterial('porcelain')} castShadow receiveShadow />
      <mesh geometry={lathe('cup', [[0, 0.04], [0.15, 0.04], [0.17, 0.06], [0.27, 0.3], [0.3, 0.44], [0.285, 0.44], [0.255, 0.31], [0.16, 0.08], [0, 0.08]])} material={ceramicMaterial('porcelain')} castShadow receiveShadow />
      <mesh geometry={handleGeometry()} material={ceramicMaterial('porcelain')} position={[0.3, 0.27, 0]} castShadow />
      <mesh geometry={circle()} material={sauceMaterial(dish.primary, 0.05)} position={[0, 0.39, 0]} scale={0.27} />
      {/anís/i.test(dish.name) && <mesh geometry={starGeometry()} material={matte('#5a2a14', 0.6)} position={[0.03, 0.395, 0.02]} scale={0.05} />}
      {tea && !/anís/i.test(dish.name) && <mesh geometry={shared.plane()} material={matte('#e9dcc4', 0.8)} position={[-0.34, 0.25, 0.05]} rotation={[0, 0.6, 0.1]} scale={[0.07, 0.09, 1]} />}
      <group position={[-0.32, 0.07, 0.24]} rotation={[0, 2.2, 0.02]}>
        <mesh geometry={shared.spoonBowl()} material={metalMaterial('#cfcac2', 0.25)} rotation={[Math.PI, 0, 0]} scale={0.5} position={[0, 0.01, 0]} />
        <mesh geometry={shared.spoonHandle()} material={metalMaterial('#cfcac2', 0.25)} rotation={[Math.PI / 2, 0, 0]} scale={[0.7, 0.45, 0.7]} position={[0, 0.02, 0.18]} />
      </group>
    </group>
  )
}
const circle = () =>
  cached('geo:hk:circle', () => {
    const g = new THREE.CircleGeometry(1, 48)
    g.rotateX(-Math.PI / 2)
    return g
  })
const handleGeometry = () => cached('geo:hk:handle', () => new THREE.TorusGeometry(0.09, 0.022, 10, 24, Math.PI * 1.2).rotateZ(-Math.PI * 0.6))
const starGeometry = () =>
  cached('geo:hk:star', () => {
    const s = new THREE.Shape()
    for (let i = 0; i <= 16; i++) {
      const a = (i / 16) * Math.PI * 2
      const r = i % 2 ? 0.45 : 1
      if (i === 0) s.moveTo(Math.cos(a) * r, Math.sin(a) * r)
      else s.lineTo(Math.cos(a) * r, Math.sin(a) * r)
    }
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.2, bevelEnabled: false })
    g.rotateX(-Math.PI / 2)
    return g
  })

export function Jarra({ dish, quality }: Props) {
  return (
    <group>
      <Coaster r={0.8} />
      <group position={[-0.18, 0, 0]}>
        <mesh geometry={lathe('jarliq', [[0, 0.05], [0.29, 0.05], [0.33, 0.6], [0.3, 0.82], [0, 0.82]])} material={sauceMaterial(dish.primary, 0.06)} />
        <Ice count={10} r={0.2} y={0.6} h={0.2} seed={7} />
        <mesh geometry={lathe('jar', [[0, 0], [0.3, 0], [0.32, 0.02], [0.36, 0.6], [0.32, 0.92], [0.34, 1.02], [0.33, 1.03], [0.305, 0.93], [0.34, 0.6], [0.3, 0.05], [0, 0.04]])} material={glassMaterial(quality)} renderOrder={2} castShadow />
        <mesh geometry={jarHandle()} material={glassMaterial(quality)} position={[-0.36, 0.55, 0]} renderOrder={2} />
        <RimFruit color={dish.secondary === '#3A2A10' ? '#f2c21c' : '#f2e06a'} position={[0.22, 1.0, 0.1]} rotation={[0, -0.5, 0]} />
      </group>
      <Glass id="jarvaso" r0={0.12} r1={0.15} h={0.5} level={0.8} liquid={dish.primary} quality={quality} position={[0.45, 0, 0.18]} />
    </group>
  )
}
const jarHandle = () => cached('geo:hk:jarhandle', () => new THREE.TorusGeometry(0.2, 0.03, 10, 30, Math.PI).rotateZ(Math.PI / 2))

export function Botella({ dish, quality }: Props) {
  const soda = dish.protein === 'gaseosa'
  const beer = !soda
  const bottleColor = soda ? '#e6eee8' : dish.secondary === '#5A2E12' ? '#5a2e12' : '#1e5a2e'
  const label = soda ? dish.secondary : dish.secondary === '#5A2E12' ? '#d6c08a' : '#eaeadf'
  return (
    <group>
      <Coaster r={0.78} />
      <group position={[-0.2, 0, 0]}>
        <mesh geometry={lathe('btlliq', [[0, 0.05], [0.15, 0.05], [0.15, 0.58], [0.08, 0.8], [0.0, 0.8]])} material={sauceMaterial(dish.primary, 0.08)} />
        <mesh
          geometry={lathe('bottle', [[0, 0], [0.16, 0], [0.17, 0.02], [0.17, 0.6], [0.1, 0.82], [0.055, 0.95], [0.055, 1.12], [0.065, 1.14], [0.06, 1.16], [0.045, 1.15], [0.045, 0.96], [0.15, 0.6], [0.15, 0.04], [0, 0.03]])}
          material={bottleGlass(bottleColor, quality)}
          renderOrder={2}
          castShadow
        />
        <mesh geometry={cached('geo:hk:label', () => new THREE.CylinderGeometry(0.172, 0.172, 0.26, 48, 1, true))} material={sauceMaterial(label, 0.45, true)} position={[0, 0.34, 0]} />
        <mesh geometry={cached('geo:hk:label2', () => new THREE.CylinderGeometry(0.173, 0.173, 0.04, 48, 1, true))} material={sauceMaterial(mixHex(label, '#000000', 0.45), 0.4, true)} position={[0, 0.48, 0]} />
        <mesh geometry={cached('geo:hk:cap', () => new THREE.CylinderGeometry(0.068, 0.07, 0.04, 24))} material={metalMaterial(soda ? '#c8102e' : '#c9a46a', 0.3)} position={[0, 1.17, 0]} />
      </group>
      <Glass id="vasobotella" r0={0.13} r1={0.16} h={0.52} level={0.78} liquid={dish.primary} quality={quality} position={[0.36, 0, 0.18]} foam={beer ? '#f6efdc' : undefined} />
    </group>
  )
}
const bottleGlass = (hex: string, quality: Quality) =>
  cached(`mat:hk:bottle:${hex}:${quality}`, () =>
    quality === 'ULTRA'
      ? new THREE.MeshPhysicalMaterial({ color: hex, roughness: 0.08, transmission: 0.85, thickness: 0.1, ior: 1.5, clearcoat: 1, side: THREE.DoubleSide })
      : new THREE.MeshPhysicalMaterial({ color: hex, roughness: 0.08, transparent: true, opacity: 0.55, clearcoat: 1, depthWrite: false, side: THREE.DoubleSide }),
  )

export function Copa({ dish, quality }: Props) {
  return (
    <group>
      <Coaster r={0.55} />
      <mesh geometry={lathe('wineliq', [[0, 0.56], [0.08, 0.58], [0.2, 0.66], [0.235, 0.76], [0, 0.76]])} material={sauceMaterial(dish.primary, 0.05)} />
      <mesh
        geometry={lathe('wine', [[0, 0], [0.2, 0], [0.21, 0.012], [0.03, 0.03], [0.018, 0.08], [0.016, 0.5], [0.06, 0.55], [0.2, 0.63], [0.26, 0.78], [0.25, 0.98], [0.24, 0.98], [0.245, 0.78], [0.19, 0.645], [0.05, 0.57], [0, 0.565]])}
        material={glassMaterial(quality)}
        renderOrder={2}
        castShadow
      />
    </group>
  )
}

export function Frozen({ dish, quality }: Props) {
  return (
    <group>
      <Coaster />
      <mesh geometry={lathe('frzliq', [[0, 0.05], [0.14, 0.05], [0.21, 0.78], [0.2, 0.84], [0.12, 0.92], [0, 0.95]])} material={slushMaterial(dish.primary)} />
      <mesh geometry={lathe('frzcup', [[0, 0], [0.15, 0], [0.155, 0.02], [0.225, 0.82], [0.215, 0.82], [0.14, 0.04], [0, 0.04]])} material={glassMaterial(quality)} renderOrder={2} castShadow />
      <Straw color={dish.secondary} position={[0.06, 0.95, 0]} rotation={[0, 0, -0.3]} length={1.1} />
      <Lime position={[0.4, 0.03, 0.25]} rotation={[0.2, 0, 0.1]} />
    </group>
  )
}
const slushMaterial = (hex: string) =>
  cached(`mat:hk:slush:${hex}`, () => new THREE.MeshPhysicalMaterial({ color: hex, roughness: 0.55, sheen: 1, sheenColor: new THREE.Color('#ffffff'), clearcoat: 0.3 }))

export function Sour({ dish, quality }: Props) {
  const drops = useMemo<Placement[]>(
    () => [
      { p: [0.04, 0.6, 0.02], s: [0.02, 0.003, 0.02] },
      { p: [-0.05, 0.6, -0.04], s: [0.016, 0.003, 0.016] },
      { p: [0.0, 0.6, 0.07], s: [0.018, 0.003, 0.018] },
    ],
    [],
  )
  return (
    <group>
      <Coaster r={0.55} />
      <mesh geometry={lathe('sourliq', [[0, 0.1], [0.12, 0.12], [0.2, 0.34], [0.22, 0.46], [0, 0.46]])} material={sauceMaterial(dish.primary, 0.08)} />
      <mesh geometry={lathe('sourfoam', [[0, 0.45], [0.222, 0.45], [0.232, 0.56], [0.2, 0.59], [0, 0.6]])} material={matte(dish.secondary, 0.9)} />
      <Scatter geometry={shared.sphere()} material={sauceMaterial('#7a3a18', 0.3)} items={drops} />
      <mesh
        geometry={lathe('sour', [[0, 0], [0.16, 0], [0.17, 0.015], [0.05, 0.04], [0.04, 0.1], [0.12, 0.11], [0.21, 0.32], [0.245, 0.58], [0.235, 0.58], [0.2, 0.33], [0.115, 0.13], [0, 0.12]])}
        material={glassMaterial(quality)}
        renderOrder={2}
        castShadow
      />
      <Lime position={[0.38, 0.03, 0.26]} rotation={[0.2, 0, 0.1]} />
    </group>
  )
}

export { geo }
