import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import type { V3 } from './choreography'
import {
  ceramicMaterial,
  glassMaterial,
  matte,
  metalMaterial,
  plateGeometry,
  sauceMaterial,
  seeded,
  shared,
  tumblerGeometry,
  tumblerLiquidGeometry,
  type CeramicTone,
  type PlateKind,
  type Quality,
} from './resources'

/* Piezas reutilizables para componer platos (dispersión instanciada, vajilla, guarniciones). */

/* ───────────────────────────── Helpers de color ───────────────────────────── */
export const mixHex = (a: string, b: string, t: number) =>
  '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString()

/* ───────────────────────────── Dispersión instanciada ───────────────────────────── */
export type Placement = { p: V3; r?: V3; s: V3 }

export function Scatter({
  geometry,
  material,
  items,
  castShadow = false,
}: {
  geometry: THREE.BufferGeometry
  material: THREE.Material
  items: Placement[]
  castShadow?: boolean
}) {
  const ref = useRef<THREE.InstancedMesh>(null)
  useLayoutEffect(() => {
    const m = ref.current
    if (!m) return
    const o = new THREE.Object3D()
    items.forEach((it, i) => {
      o.position.set(...it.p)
      o.rotation.set(...(it.r ?? [0, 0, 0]))
      o.scale.set(...it.s)
      o.updateMatrix()
      m.setMatrixAt(i, o.matrix)
    })
    m.instanceMatrix.needsUpdate = true
    m.computeBoundingSphere()
  }, [items])
  return (
    <instancedMesh ref={ref} args={[geometry, material, items.length]} castShadow={castShadow} />
  )
}

export function scatter(
  seed: number,
  count: number,
  fn: (rnd: () => number, i: number) => Placement,
): Placement[] {
  const rnd = seeded(seed)
  return Array.from({ length: count }, (_, i) => fn(rnd, i))
}

export const disc = (rnd: () => number, rMin: number, rMax: number, cx = 0, cz = 0) => {
  const a = rnd() * Math.PI * 2
  const r = rMin + (rMax - rMin) * Math.sqrt(rnd())
  return [cx + Math.cos(a) * r, cz + Math.sin(a) * r] as const
}

/* ───────────────────────────── Piezas comunes ───────────────────────────── */

export function Plate({ kind, tone }: { kind: PlateKind; tone: CeramicTone }) {
  return <mesh geometry={plateGeometry(kind)} material={ceramicMaterial(tone)} castShadow receiveShadow />
}

export function Tumbler({ position, liquid, quality }: { position: V3; liquid: string; quality: Quality }) {
  return (
    <group position={position}>
      <mesh geometry={tumblerLiquidGeometry()} material={sauceMaterial(liquid, 0.08)} />
      <mesh geometry={tumblerGeometry()} material={glassMaterial(quality)} renderOrder={2} />
    </group>
  )
}

export function Spoon({ position, rotY }: { position: V3; rotY: number }) {
  const m = metalMaterial()
  return (
    <group position={position} rotation={[0.05, rotY, 0.06]}>
      <mesh geometry={shared.spoonBowl()} material={m} rotation={[Math.PI, 0, 0]} position={[0, 0.035, 0]} castShadow />
      <mesh
        geometry={shared.spoonHandle()}
        material={m}
        rotation={[Math.PI / 2 - 0.08, 0, 0]}
        position={[0, 0.06, 0.38]}
        castShadow
      />
    </group>
  )
}

export function Flakes({ seed, count, area, color = '#f6f1ea' }: { seed: number; count: number; area: (rnd: () => number) => V3; color?: string }) {
  const items = useMemo(
    () =>
      scatter(seed, count, (rnd) => {
        const s = 0.012 + rnd() * 0.014
        return { p: area(rnd), r: [rnd() * 6, rnd() * 6, rnd() * 6], s: [s, s * 0.35, s] }
      }),
    [seed, count, area],
  )
  return <Scatter geometry={shared.flake()} material={sauceMaterial(color, 0.3)} items={items} />
}

export function Greens({ seed, count, area, color = '#5f8f34', size = 1 }: { seed: number; count: number; area: (rnd: () => number) => V3; color?: string; size?: number }) {
  const items = useMemo(
    () =>
      scatter(seed, count, (rnd) => {
        const s = (0.6 + rnd() * 0.7) * size
        return { p: area(rnd), r: [-Math.PI / 2 + rnd() * 0.9, rnd() * 6, rnd() * 0.6], s: [s, s, s] }
      }),
    [seed, count, area, size],
  )
  return (
    <Scatter geometry={shared.leaf()} material={matte(color, 0.55, { side: THREE.DoubleSide })} items={items} />
  )
}

