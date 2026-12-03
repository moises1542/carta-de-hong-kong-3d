import { memo, useEffect, useMemo, useRef } from 'react'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import type { Dish } from '../data/dishes'
import { actions, getState, selectActiveDish, selectActiveIndex, setState, useStore } from '../state/store'
import { runtime } from '../state/runtime'
import { sampleChoreography, type V3 } from './choreography'
import {
  blobGeometry,
  coupeGeometry,
  coupeLiquidGeometry,
  createLabelTexture,
  domeGeometry,
  fishSliceGeometry,
  glassMaterial,
  matte,
  metalMaterial,
  octopusMaterial,
  poolGeometry,
  sauceMaterial,
  shared,
  steakSliceGeometry,
  stoneMaterial,
  swoosh,
  tentacle,
  vertexMaterial,
  type Quality,
} from './resources'
import { Hotspots } from '../components/Hotspots'
import { PhotoCard } from './PhotoCard'
import { Flakes, Greens, Plate, Scatter, Spoon, Tumbler, disc, mixHex, scatter } from './dishParts'
import { AjiDeGallina, Causa, LomoSaltado, Tacacho } from './PeruvianDishes'
import * as HK from './food/HongKongDishes'
import * as Bebidas from './food/Drinks'

/* ──────────────────────────────────────────────────────────────────────────
 *  DishShowcase3D
 *  · Composición procedural por tipo de plato (torno cerámico + pieza
 *    principal + guarnición + copita de maridaje + cuchara de latón)
 *  · Formación/carrusel con física spring
 *  · Pedestal de piedra con cartela Canvas 2D dinámica
 *  · Inspección libre 360° arrastrando sobre el plato activo
 * ────────────────────────────────────────────────────────────────────────── */

import { HOTSPOT_ANCHORS, TUMBLER_HONDO, TUMBLER_LLANO } from './anchors'
export { HOTSPOT_ANCHORS }

const BASE_TILT = 0.62

/* ───────────────────────────── Presentaciones ───────────────────────────── */

const pulpoFlakes = (rnd: () => number): V3 => {
  const [x, z] = disc(rnd, 0, 0.5)
  return [x, 0.26 + rnd() * 0.08, z]
}
const pulpoGreens = (rnd: () => number): V3 => {
  const [x, z] = disc(rnd, 0, 0.16, -0.38, 0.26)
  return [x, 0.27 + rnd() * 0.05, z]
}

function Pulpo({ dish, quality }: { dish: Dish; quality: Quality }) {
  const t0 = tentacle(0)
  const t1 = tentacle(1)
  const suckerMat = matte('#e9c6b2', 0.45)
  const suckerItems = useMemo(() => {
    const toItems = (ms: THREE.Matrix4[]) =>
      ms.map((m) => {
        const p = new THREE.Vector3()
        const q = new THREE.Quaternion()
        const s = new THREE.Vector3()
        m.decompose(p, q, s)
        const e = new THREE.Euler().setFromQuaternion(q)
        return { p: p.toArray() as V3, r: [e.x, e.y, e.z] as V3, s: s.toArray() as V3 }
      })
    return [...toItems(t0.userData.suckers), ...toItems(t1.userData.suckers)]
  }, [t0, t1])
  const dots = useMemo(
    () =>
      scatter(21, 7, (rnd, i) => {
        const a = -0.2 + i * 0.22
        const r = 0.6 + rnd() * 0.05
        const s = 0.03 + rnd() * 0.022
        return { p: [Math.cos(a) * r, 0.085, Math.sin(a) * r + 0.06], s: [s, s * 0.5, s] }
      }),
    [],
  )
  return (
    <group>
      <Plate kind="llano" tone="bone" />
      <mesh
        geometry={poolGeometry('panca', 0.46, 0.13, 5)}
        material={sauceMaterial(mixHex(dish.primary, '#4a160c', 0.62), 0.3)}
        position={[0.04, 0.052, 0.04]}
        receiveShadow
      />
      <mesh geometry={t0} material={octopusMaterial()} castShadow receiveShadow />
      <mesh geometry={t1} material={octopusMaterial()} castShadow receiveShadow />
      <Scatter geometry={shared.lowSphere()} material={suckerMat} items={suckerItems} />
      <Scatter geometry={shared.sphere()} material={sauceMaterial(dish.secondary, 0.18)} items={dots} />
      <Flakes seed={4} count={36} area={pulpoFlakes} />
      <Greens seed={8} count={14} area={pulpoGreens} />
      <Tumbler position={TUMBLER_LLANO} liquid={mixHex(dish.secondary, '#ffd27a', 0.3)} quality={quality} />
      <Spoon position={[-0.78, 0.13, 0.42]} rotY={0.9} />
    </group>
  )
}

const pescadoGreens = (rnd: () => number): V3 => {
  const [x, z] = disc(rnd, 0, 0.3)
  return [x, 0.17 + rnd() * 0.04, z]
}
const pescadoFlakes = (rnd: () => number): V3 => {
  const [x, z] = disc(rnd, 0.05, 0.4)
  return [x, 0.15 + rnd() * 0.03, z]
}

function Pescado({ dish, quality }: { dish: Dish; quality: Quality }) {
  const slices = useMemo(
    () =>
      Array.from({ length: 6 }, (_, i) => {
        const a = -2.4 + i * 0.95
        const r = 0.3
        return { p: [Math.cos(a) * r, 0.105 + i * 0.006, Math.sin(a) * r] as V3, rot: -a + Math.PI / 2 }
      }),
    [],
  )
  const oil = useMemo(
    () =>
      scatter(31, 12, (rnd) => {
        const [x, z] = disc(rnd, 0.38, 0.6)
        const s = 0.018 + rnd() * 0.026
        return { p: [x, 0.083, z], s: [s, s * 0.35, s] }
      }),
    [],
  )
  const onions = useMemo(
    () =>
      scatter(12, 5, (rnd) => {
        const [x, z] = disc(rnd, 0.05, 0.32)
        return { p: [x, 0.16, z], r: [Math.PI / 2 + (rnd() - 0.5) * 0.4, 0, rnd() * 6], s: [1, 1, 1] }
      }),
    [],
  )
  const corn = useMemo(
    () =>
      scatter(17, 11, (rnd) => {
        const [x, z] = disc(rnd, 0.44, 0.62)
        const s = 0.028 + rnd() * 0.008
        return { p: [x, 0.09, z], s: [s, s * 0.9, s * 1.1] }
      }),
    [],
  )
  const fishGeo = fishSliceGeometry()
  const fishMat = vertexMaterial('fish', 0.32, 0.75)
  return (
    <group>
      <Plate kind="hondo" tone="bone" />
      <mesh
        geometry={poolGeometry('tigre', 0.66, 0.025, 9)}
        material={sauceMaterial(mixHex('#f2efe6', dish.secondary, 0.32), 0.06)}
        position={[0, 0.06, 0]}
        receiveShadow
      />
      {slices.map((s, i) => (
        <mesh
          key={i}
          geometry={fishGeo}
          material={fishMat}
          position={s.p}
          rotation={[0.12, s.rot, -0.1]}
          castShadow
          receiveShadow
        />
      ))}
      <Scatter geometry={shared.sphere()} material={sauceMaterial('#4a8a26', 0.12)} items={oil} />
      <Scatter geometry={shared.onion()} material={sauceMaterial('#9c3f77', 0.35)} items={onions} />
      <Scatter geometry={shared.sphere()} material={sauceMaterial('#f1c04a', 0.35)} items={corn} castShadow />
      <Greens seed={14} count={12} area={pescadoGreens} color="#6aa13d" />
      <Flakes seed={6} count={18} area={pescadoFlakes} />
      <Tumbler position={TUMBLER_HONDO} liquid={mixHex('#efe6b8', dish.primary, 0.15)} quality={quality} />
      <Spoon position={[-0.84, 0.35, 0.5]} rotY={0.95} />
    </group>
  )
}

const corteChimi = (rnd: () => number): V3 => {
  const x = -0.48 + rnd() * 0.62
  return [x, 0.31 + rnd() * 0.04, (rnd() - 0.5) * 0.36]
}
const corteSalt = (rnd: () => number): V3 => [-0.45 + rnd() * 0.6, 0.3 + rnd() * 0.04, (rnd() - 0.5) * 0.3]

function Corte({ dish, quality }: { dish: Dish; quality: Quality }) {
  const slices = useMemo(
    () =>
      Array.from({ length: 6 }, (_, i) => ({
        p: [-0.46 + i * 0.118, 0.17, 0.02 + Math.sin(i * 0.7) * 0.05] as V3,
        r: [0, 0.18 - i * 0.05, -0.32] as V3,
      })),
    [],
  )
  const chimi = useMemo(
    () =>
      scatter(41, 34, (rnd) => {
        const s = 0.012 + rnd() * 0.012
        return { p: corteChimi(rnd), r: [rnd() * 6, rnd() * 6, 0], s: [s, s * 0.6, s] }
      }),
    [],
  )
  const reds = useMemo(
    () =>
      scatter(43, 12, (rnd) => {
        const s = 0.01 + rnd() * 0.008
        return { p: corteChimi(rnd), r: [rnd() * 6, rnd() * 6, 0], s: [s, s * 0.6, s] }
      }),
    [],
  )
  const steakGeo = steakSliceGeometry()
  const steakMat = vertexMaterial('steak', 0.55, 0.55)
  return (
    <group>
      <Plate kind="llano" tone="charcoal" />
      <mesh
        geometry={swoosh('wine', [[-0.62, 0.07, 0.42], [-0.25, 0.07, 0.56], [0.2, 0.07, 0.55], [0.58, 0.07, 0.34]], 0.07)}
        material={sauceMaterial(mixHex('#3d0812', dish.primary, 0.18), 0.12)}
        receiveShadow
      />
      <mesh
        geometry={blobGeometry('pure', 0.2, 0.16, 4)}
        material={matte('#e3cd99', 0.62)}
        position={[0.4, 0.06, -0.28]}
        scale={[1.15, 0.75, 1]}
        castShadow
        receiveShadow
      />
      {slices.map((s, i) => (
        <mesh key={i} geometry={steakGeo} material={steakMat} position={s.p} rotation={s.r} castShadow receiveShadow />
      ))}
      <Scatter geometry={shared.crumb()} material={matte('#3f6b22', 0.6)} items={chimi} />
      <Scatter geometry={shared.crumb()} material={matte('#a3361f', 0.6)} items={reds} />
      <Flakes seed={9} count={22} area={corteSalt} color="#f3dcd5" />
      <Tumbler position={TUMBLER_LLANO} liquid="#4d0a18" quality={quality} />
      <Spoon position={[-0.78, 0.13, -0.42]} rotY={2.3} />
    </group>
  )
}

const postreSalt = (rnd: () => number): V3 => {
  const [x, z] = disc(rnd, 0, 0.16, -0.12, 0)
  return [x, 0.44 + rnd() * 0.02, z]
}

function Postre({ dish, quality }: { dish: Dish; quality: Quality }) {
  const crumbs = useMemo(
    () =>
      scatter(51, 30, (rnd) => {
        const a = 0.6 + rnd() * 2.6
        const r = 0.5 + rnd() * 0.22
        const s = 0.018 + rnd() * 0.022
        return { p: [Math.cos(a) * r - 0.05, 0.075, Math.sin(a) * r * 0.9], r: [rnd() * 6, rnd() * 6, rnd() * 6], s: [s, s * 0.8, s] }
      }),
    [],
  )
  const gold = useMemo(
    () =>
      scatter(57, 4, (rnd) => {
        const s = 0.9 + rnd() * 0.8
        return { p: [-0.12 + (rnd() - 0.5) * 0.16, 0.465, (rnd() - 0.5) * 0.16], r: [-Math.PI / 2 + (rnd() - 0.5) * 0.5, rnd() * 6, 0], s: [s, s, s] }
      }),
    [],
  )
  return (
    <group>
      <Plate kind="llano" tone="bone" />
      <mesh
        geometry={swoosh('caramel', [[-0.6, 0.07, 0.25], [-0.25, 0.07, 0.5], [0.15, 0.07, 0.42], [0.45, 0.07, 0.55], [0.68, 0.07, 0.3]], 0.065)}
        material={sauceMaterial(dish.secondary, 0.1)}
        receiveShadow
      />
      <mesh
        geometry={domeGeometry()}
        material={sauceMaterial(mixHex('#24100a', dish.primary, 0.08), 0.22)}
        position={[-0.12, 0.05, 0]}
        castShadow
        receiveShadow
      />
      <mesh
        geometry={blobGeometry('quenelle', 0.13, 0.07, 12)}
        material={vertexFreeCream()}
        position={[0.42, 0.1, 0.18]}
        scale={[1.55, 0.8, 0.95]}
        rotation={[0, -0.5, 0]}
        castShadow
      />
      <Scatter geometry={shared.crumb()} material={matte('#3a2015', 0.95)} items={crumbs} castShadow />
      <Scatter geometry={shared.leaf()} material={metalMaterial('#d8ac48', 0.28)} items={gold} />
      <Flakes seed={13} count={16} area={postreSalt} />
      <Tumbler position={TUMBLER_LLANO} liquid={mixHex('#6b2410', dish.primary, 0.25)} quality={quality} />
      <Spoon position={[-0.8, 0.13, 0.4]} rotY={0.9} />
    </group>
  )
}
const vertexFreeCream = () => matte('#efe1c6', 0.58)

function Coctel({ dish, quality }: { dish: Dish; quality: Quality }) {
  const snacks = useMemo(
    () =>
      scatter(61, 9, (rnd) => {
        const [x, z] = disc(rnd, 0.55, 0.75)
        const s = 0.035 + rnd() * 0.015
        return { p: [x, 0.085, z], r: [rnd() * 6, rnd() * 6, 0], s: [s, s * 0.7, s] }
      }),
    [],
  )
  return (
    <group>
      <group scale={[0.92, 1, 0.92]}>
        <Plate kind="llano" tone="charcoal" />
      </group>
      <group position={[0, 0.05, 0]}>
        <mesh geometry={coupeLiquidGeometry()} material={sauceMaterial(dish.primary, 0.04)} />
        <mesh geometry={coupeGeometry()} material={glassMaterial(quality)} renderOrder={2} castShadow />
        <mesh geometry={shared.peel()} material={sauceMaterial(dish.secondary, 0.3)} position={[0.3, 0.55, 0]} rotation={[0, 0, 0.5]} />
      </group>
      <Scatter geometry={shared.crumb()} material={sauceMaterial(dish.secondary, 0.4)} items={snacks} castShadow />
    </group>
  )
}

/** Composición memorizada: solo se reconstruye si cambian los datos visuales del plato. */
const Composition = memo(
  function Composition({ dish, quality }: { dish: Dish; quality: Quality }) {
    switch (dish.form) {
      case 'foto':
        return <PhotoCard dish={dish} />
      case 'lomo':
        return <LomoSaltado dish={dish} quality={quality} />
      case 'causa':
        return <Causa dish={dish} quality={quality} />
      case 'tacacho':
        return <Tacacho dish={dish} quality={quality} />
      case 'aji':
        return <AjiDeGallina dish={dish} quality={quality} />
      case 'pescado':
        return <Pescado dish={dish} quality={quality} />
      case 'corte':
        return <Corte dish={dish} quality={quality} />
      case 'postre':
        return <Postre dish={dish} quality={quality} />
      case 'coctel':
        return <Coctel dish={dish} quality={quality} />
      case 'saltado':
        return <HK.Saltado dish={dish} quality={quality} />
      case 'tallarin':
        return <HK.Tallarin dish={dish} quality={quality} />
      case 'arroz':
        return <HK.Arroz dish={dish} quality={quality} />
      case 'guiso':
        return <HK.Guiso dish={dish} quality={quality} />
      case 'bistec':
        return <HK.Bistec dish={dish} quality={quality} />
      case 'apanado':
        return <HK.Apanado dish={dish} quality={quality} />
      case 'filete':
        return <HK.Filete dish={dish} quality={quality} />
      case 'pescadoFrito':
        return <HK.PescadoFrito dish={dish} quality={quality} />
      case 'ceviche':
        return <HK.Ceviche dish={dish} quality={quality} />
      case 'jalea':
        return <HK.Jalea dish={dish} quality={quality} />
      case 'chicharron':
        return <HK.Chicharron dish={dish} quality={quality} />
      case 'combo':
        return <HK.Combo dish={dish} quality={quality} />
      case 'olivo':
        return <HK.Olivo dish={dish} quality={quality} />
      case 'sopa':
        return <HK.Sopa dish={dish} quality={quality} />
      case 'cazuela':
        return <HK.Cazuela dish={dish} quality={quality} />
      case 'huancaina':
        return <HK.Huancaina dish={dish} quality={quality} />
      case 'croqueta':
        return <HK.Croqueta dish={dish} quality={quality} />
      case 'ensalada':
        return <HK.Ensalada dish={dish} quality={quality} />
      case 'tortilla':
        return <HK.Tortilla dish={dish} quality={quality} />
      case 'torreja':
        return <HK.Torreja dish={dish} quality={quality} />
      case 'tamal':
        return <HK.Tamal dish={dish} quality={quality} />
      case 'sandwich':
        return <HK.Sandwich dish={dish} quality={quality} />
      case 'jugo':
        return <Bebidas.Jugo dish={dish} quality={quality} />
      case 'taza':
        return <Bebidas.Taza dish={dish} quality={quality} />
      case 'jarra':
        return <Bebidas.Jarra dish={dish} quality={quality} />
      case 'botella':
        return <Bebidas.Botella dish={dish} quality={quality} />
      case 'copa':
        return <Bebidas.Copa dish={dish} quality={quality} />
      case 'frozen':
        return <Bebidas.Frozen dish={dish} quality={quality} />
      case 'sour':
        return <Bebidas.Sour dish={dish} quality={quality} />
      default:
        return <Pulpo dish={dish} quality={quality} />
    }
  },
  (a, b) =>
    a.quality === b.quality &&
    a.dish.form === b.dish.form &&
    a.dish.primary === b.dish.primary &&
    a.dish.secondary === b.dish.secondary &&
    a.dish.image === b.dish.image &&
    a.dish.name === b.dish.name &&
    a.dish.protein === b.dish.protein &&
    a.dish.pairing === b.dish.pairing &&
    a.dish.sides.join() === b.dish.sides.join() &&
    a.dish.parts.join() === b.dish.parts.join(),
)

/* ───────────────────────────── Ítem del carrusel ───────────────────────────── */

interface SpringState {
  pos: THREE.Vector3
  vel: THREE.Vector3
  scale: number
  scaleVel: number
}

/** platos que acompañan al activo en la formación (rendimiento con cartas largas) */
const VISIBLE_AHEAD = 3
const VISIBLE_SIDE = 2
const MOUNT_RADIUS = 6

const STIFF = 120
const DAMP = 15

function DishItem({
  dish,
  index,
  count,
  isActive,
  quality,
  hotspots,
}: {
  dish: Dish
  index: number
  count: number
  isActive: boolean
  quality: Quality
  hotspots: boolean
}) {
  const outer = useRef<THREE.Group>(null)
  const comp = useRef<THREE.Group>(null)
  const inner = useRef<THREE.Group>(null)
  const spring = useRef<SpringState>({
    pos: new THREE.Vector3(index * 1.5, 0, -3),
    vel: new THREE.Vector3(),
    scale: 0,
    scaleVel: 0,
  })
  const target = useMemo(() => new THREE.Vector3(), [])
  const idle = useRef(Math.random() * 10)
  const wasActive = useRef(isActive)

  useEffect(() => {
    // "pop" con física spring al pasar al frente
    if (isActive && !wasActive.current) spring.current.scaleVel += 2.4
    wasActive.current = isActive
  }, [isActive])

  useFrame((state, rawDelta) => {
    const g = outer.current
    const ig = inner.current
    if (!g || !ig) return
    const delta = Math.min(rawDelta, 0.1)
    const c = sampleChoreography(runtime.scroll.stage, state.size.width / state.size.height)
    const active = runtime.sceneActiveIndex
    let k = index - active
    if (k > count / 2) k -= count
    if (k < -count / 2) k += count

    // En apaisado la ficha ocupa la columna izquierda: los demás platos forman una
    // procesión que se aleja hacia la derecha y el fondo. En vertical, abanico simétrico.
    const wide = state.size.width / state.size.height >= 1.25
    let ts: number
    let facing = -k * 0.5
    if (k === 0) {
      target.set(0, 0, 0)
      ts = 1
    } else {
      const R = 4.1
      let ang: number
      let sy: number
      let hx: number
      let size = 0.56
      if (wide) {
        const m = (index - active + count) % count // 1 … count-1 (el siguiente plato va primero)
        const vis = Math.min(count - 1, VISIBLE_AHEAD)
        ang = m * Math.min(0.46, 2.5 / Math.max(1, vis))
        sy = 0.2 + m * 0.07
        hx = 2 + m * 0.5
        size = Math.max(0.34, 0.58 - m * 0.03)
        facing = -ang * 0.55
      } else {
        ang = k * (count > 4 ? 0.5 : 0.62)
        sy = 0.25 + Math.abs(k) * 0.08
        hx = k * 1.8
      }
      // solo unos pocos platos acompañan en escena: el resto encoge y se desmonta
      const m = (index - active + count) % count
      const hidden = wide ? m > VISIBLE_AHEAD : Math.abs(k) > VISIBLE_SIDE
      if (hidden) size = 0
      const sx = Math.sin(ang) * R
      const sz = -(1 - Math.cos(ang)) * R - 0.9
      const hz = -4
      target.set(hx + (sx - hx) * c.spread, sy * c.spread, hz + (sz - hz) * c.spread)
      ts = size * c.spread
    }

    const sp = spring.current
    // integración spring semi-implícita con sub-pasos: converge en tiempo real
    // aunque el equipo renderice a pocos FPS (sin platos "fantasma" rezagados)
    let remaining = Math.min(rawDelta, 0.3)
    while (remaining > 1e-5) {
      const dt = Math.min(remaining, 1 / 60)
      remaining -= dt
      sp.vel.x += (STIFF * (target.x - sp.pos.x) - DAMP * sp.vel.x) * dt
      sp.vel.y += (STIFF * (target.y - sp.pos.y) - DAMP * sp.vel.y) * dt
      sp.vel.z += (STIFF * (target.z - sp.pos.z) - DAMP * sp.vel.z) * dt
      sp.pos.addScaledVector(sp.vel, dt)
      sp.scaleVel += (STIFF * (ts - sp.scale) - DAMP * sp.scaleVel) * dt
      sp.scale = Math.max(0, sp.scale + sp.scaleVel * dt)
    }

    g.position.copy(sp.pos)
    g.scale.setScalar(Math.max(0.0001, sp.scale))
    g.visible = sp.scale > 0.05

    idle.current += delta
    if (k === 0) {
      const t = state.clock.elapsedTime
      const heroInfluence = Math.max(0, 1 - runtime.scroll.stage) * 0.7 + 0.3
      const tiltX = BASE_TILT + runtime.pointer.y * -0.14 * heroInfluence + runtime.drag.rotX
      const rotY = c.turn + runtime.pointer.x * 0.32 * heroInfluence + runtime.drag.rotY + autoSpin.value + restSpin.value
      ig.rotation.x = THREE.MathUtils.damp(ig.rotation.x, tiltX, 6, delta)
      ig.rotation.y = THREE.MathUtils.damp(ig.rotation.y, rotY, runtime.drag.active ? 18 : 5, delta)
      const vTilt = THREE.MathUtils.clamp(runtime.scroll.velocity * 0.006, -0.14, 0.14)
      ig.rotation.z = THREE.MathUtils.damp(ig.rotation.z, vTilt, 4, delta)
      ig.position.y = Math.sin(t * 1.1) * 0.05
    } else {
      ig.rotation.x = THREE.MathUtils.damp(ig.rotation.x, 0.5, 4, delta)
      ig.rotation.y = THREE.MathUtils.damp(ig.rotation.y, facing + Math.sin(idle.current * 0.4) * 0.3, 3, delta)
      ig.rotation.z = THREE.MathUtils.damp(ig.rotation.z, 0, 4, delta)
      ig.position.y = Math.sin(idle.current * 0.9 + index) * 0.06
    }
  })

  const onPointerDown = (e: ThreeEvent<PointerEvent>) => {
    if (!isActive) return
    e.stopPropagation()
    startDrag(e.nativeEvent)
  }
  const onClick = (e: ThreeEvent<MouseEvent>) => {
    if (isActive || dragMoved.value) return
    e.stopPropagation()
    actions.setActive(dish.id)
  }

  return (
    <group
      ref={outer}
      onPointerDown={onPointerDown}
      onClick={onClick}
      onPointerOver={(e) => {
        e.stopPropagation()
        document.body.style.cursor = isActive ? 'grab' : 'pointer'
        if (isActive && !getState().hoverDish) setState({ hoverDish: true })
      }}
      onPointerOut={() => {
        if (!runtime.drag.active) document.body.style.cursor = ''
        if (getState().hoverDish) setState({ hoverDish: false })
      }}
    >
      <group ref={inner}>
        <group ref={comp}>
          <Composition dish={dish} quality={quality} />
        </group>
        {isActive && hotspots && <Hotspots form={dish.form} occluder={comp} />}
      </group>
    </group>
  )
}

/* ───────────────────────────── Arrastre / inspección ───────────────────────────── */

const autoSpin = { value: 0 }
/** giro lento del plato en las escenas que lo piden (Mesa privada); vuelve a su frente al salir */
const restSpin = { value: 0 }
const dragMoved = { value: false }

function startDrag(ev: PointerEvent) {
  const drag = runtime.drag
  drag.active = true
  dragMoved.value = false
  document.body.style.cursor = 'grabbing'
  let lx = ev.clientX
  let ly = ev.clientY
  const sx = ev.clientX
  const sy = ev.clientY
  const move = (e: PointerEvent) => {
    const dx = e.clientX - lx
    const dy = e.clientY - ly
    lx = e.clientX
    ly = e.clientY
    if (Math.abs(e.clientX - sx) + Math.abs(e.clientY - sy) > 5) dragMoved.value = true
    drag.rotY += dx * 0.009
    drag.rotX = THREE.MathUtils.clamp(drag.rotX + dy * 0.006, -0.75, 0.9)
  }
  const up = () => {
    drag.active = false
    document.body.style.cursor = ''
    window.removeEventListener('pointermove', move)
    window.removeEventListener('pointerup', up)
    window.removeEventListener('pointercancel', up)
    window.setTimeout(() => (dragMoved.value = false), 0)
  }
  window.addEventListener('pointermove', move)
  window.addEventListener('pointerup', up)
  window.addEventListener('pointercancel', up)
}

/* ───────────────────────────── Pedestal + cartela ───────────────────────────── */

const RING_WARM = new THREE.Color('#ffd9a8')

function Pedestal({ follow }: { follow: React.RefObject<THREE.Group> }) {
  const ref = useRef<THREE.Group>(null)
  const ringMat = useMemo(
    () => new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false, transparent: true, opacity: 0.9 }),
    [],
  )
  const dish = useStore(selectActiveDish)
  const label = useMemo(() => createLabelTexture(), [])
  const labelMat = useMemo(
    () => new THREE.MeshBasicMaterial({ map: label.texture, transparent: true, toneMapped: false }),
    [label],
  )
  const labelRef = useRef<THREE.Mesh>(null)
  const ringLevel = useRef(0.2)
  const ringRef = useRef<THREE.Mesh>(null)

  useEffect(() => {
    let alive = true
    const data = { name: dish.name || 'NUEVO PLATO', category: dish.category, price: dish.price || '—', secondary: dish.secondary }
    label.draw(data)
    document.fonts?.ready.then(() => alive && label.draw(data))
    // la cartela entra con un leve "flip" al cambiar
    if (labelRef.current) labelRef.current.rotation.x = -0.9
    return () => {
      alive = false
    }
  }, [dish.name, dish.category, dish.price, dish.secondary, label])

  useEffect(
    () => () => {
      label.texture.dispose()
      labelMat.dispose()
      ringMat.dispose()
    },
    [label, labelMat, ringMat],
  )

  useFrame((state, delta) => {
    const g = ref.current
    const f = follow.current
    if (!g || !f) return
    const c = sampleChoreography(runtime.scroll.stage, state.size.width / state.size.height)
    labelMat.opacity = THREE.MathUtils.damp(labelMat.opacity, c.label, 5, delta)
    if (labelRef.current) labelRef.current.visible = labelMat.opacity > 0.01
    g.position.x = THREE.MathUtils.damp(g.position.x, f.position.x, 6, delta)
    g.position.z = THREE.MathUtils.damp(g.position.z, f.position.z, 6, delta)
    ringLevel.current = THREE.MathUtils.damp(ringLevel.current, c.ring, 5, delta)
    // anillo: color del plato templado hacia ámbar, sin llegar a "neón"
    ringMat.color.copy(runtime.colors.primary).lerp(RING_WARM, 0.5).multiplyScalar(0.1 + ringLevel.current * 1.2)
    ringMat.opacity = Math.min(1, ringLevel.current * 1.4)
    if (ringRef.current) ringRef.current.visible = ringLevel.current > 0.02
    if (labelRef.current) labelRef.current.rotation.x = THREE.MathUtils.damp(labelRef.current.rotation.x, -0.2, 7, delta)
  })

  return (
    <group ref={ref}>
      <mesh geometry={shared.pedestal()} material={stoneMaterial()} position={[0, -1.95, 0]} receiveShadow castShadow />
      <mesh ref={ringRef} geometry={shared.pedestalRing()} material={ringMat} position={[0, -1.7, 0]} rotation={[Math.PI / 2, 0, 0]} />
      {/* cartela: placa montada en el frente del pedestal */}
      <mesh ref={labelRef} geometry={shared.plane()} material={labelMat} position={[0, -1.955, 1.222]} scale={[1.28, 0.375, 1]} />
    </group>
  )
}

/* ───────────────────────────── Showcase ───────────────────────────── */

export function DishShowcase3D() {
  const view = useStore((s) => s.view)
  const activeIndex = useStore(selectActiveIndex)
  const quality = useStore((s) => s.settings.quality)
  const autoRotate = useStore((s) => s.settings.autoRotate)
  const showHotspots = useStore((s) => s.settings.hotspots)
  const stage = useRef<THREE.Group>(null)

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.1)
    const g = stage.current
    if (!g) return
    const c = sampleChoreography(runtime.scroll.stage, state.size.width / state.size.height)
    g.position.x = THREE.MathUtils.damp(g.position.x, c.model[0], 5, delta)
    g.position.y = THREE.MathUtils.damp(g.position.y, c.model[1], 5, delta)
    g.position.z = THREE.MathUtils.damp(g.position.z, c.model[2], 5, delta)

    if (autoRotate && !runtime.drag.active) autoSpin.value += delta * 0.35
    if (c.spin > 0.5 && !runtime.drag.active) restSpin.value += delta * 0.16
    else if (c.spin <= 0.5) {
      const full = Math.round(restSpin.value / (Math.PI * 2)) * Math.PI * 2
      restSpin.value = THREE.MathUtils.damp(restSpin.value, full, 3, delta)
    }
    // al soltar, la inspección regresa suavemente a la coreografía
    if (!runtime.drag.active) {
      runtime.drag.rotX = THREE.MathUtils.damp(runtime.drag.rotX, 0, 2.2, delta)
      const turns = Math.round(runtime.drag.rotY / (Math.PI * 2)) * Math.PI * 2
      runtime.drag.rotY = THREE.MathUtils.damp(runtime.drag.rotY, turns, 1.8, delta)
    }
  })

  return (
    <>
      <group ref={stage}>
        {view.map((d, i) => {
          const n = view.length
          let k = i - activeIndex
          if (k > n / 2) k -= n
          if (k < -n / 2) k += n
          if (Math.abs(k) > MOUNT_RADIUS) return null
          return (
          <DishItem
            key={d.id}
            dish={d}
            index={i}
            count={view.length}
            isActive={i === activeIndex}
            quality={quality}
            hotspots={showHotspots}
          />
          )
        })}
      </group>
      <Pedestal follow={stage} />
    </>
  )
}
