import { useMemo } from 'react'
import * as THREE from 'three'
import type { Dish, DishForm, Protein } from '../../data/dishes'
import type { V3 } from '../choreography'
import { Flakes, Plate } from '../dishParts'
import { TUMBLER_HONDO, TUMBLER_LLANO } from '../anchors'
import { Causa, fbm, geo, onionMaterial, rectPlateGeometries } from '../PeruvianDishes'
import { cached, ceramicMaterial, matte, sauceMaterial, shared, type Quality } from '../resources'
import {
  Bread,
  Camote,
  Choclo,
  EggHalf,
  FriedEgg,
  FriedPile,
  Fries,
  Greens,
  Lettuce,
  Lime,
  Mussel,
  Olive,
  OnionPile,
  PairingGlass,
  Platano,
  Rings,
  Salad,
  SaltadoVeg,
  SaucePool,
  Sarza,
  Scatter,
  Seafood,
  Shrimps,
  Sides,
  Slice,
  Strips,
  TintedRice,
  TomatoHalf,
  YucaSticks,
  breadGeometry,
  breadMaterial,
  breadedMaterial,
  disc,
  friedMaterial,
  grillMaterial,
  mixHex,
  pieces,
  scatter,
  slabGeometry,
  type Placement,
} from './parts'

/* ──────────────────────────────────────────────────────────────────────────
 *  Carta de Hong Kong en 3D — presentaciones de platos.
 *  Cada presentación usa los datos del plato: color primario/secundario,
 *  proteína y guarniciones (arroz, papas, yuca, sarza, huevo, plátano…).
 * ────────────────────────────────────────────────────────────────────────── */

type Props = { dish: Dish; quality: Quality }

/** Huecos de guarnición sobre el plato llano: [x, y, z, giro]. */
const LLANO_SLOTS: [number, number, number, number][] = [
  [-0.4, 0.05, -0.22, 0],
  [-0.28, 0.05, 0.42, 0.6],
  [0.42, 0.05, 0.38, -0.4],
  [0.5, 0.05, -0.2, 0.3],
]

const PROTEIN_COLOR: Partial<Record<Protein, string>> = {
  res: '#5a2614',
  pollo: '#d79a52',
  cerdo: '#8e4a22',
  pescado: '#f1e6d2',
}

const herbs = (cx: number, cz: number, r: number, y: number) => (rnd: () => number): V3 => {
  const [x, z] = disc(rnd, 0, r, cx, cz)
  return [x, y + rnd() * 0.05, z]
}

/* ───────────────────────────── Salteados ───────────────────────────── */

export function Saltado({ dish, quality }: Props) {
  const color = PROTEIN_COLOR[dish.protein] ?? '#5a2614'
  const chicken = dish.protein === 'pollo'
  return (
    <group>
      <Plate kind="llano" tone="porcelain" />
      <SaucePool position={[0.18, 0.05, 0.06]} color={mixHex('#4a170c', dish.primary, 0.12)} radius={0.46} seed={31} />
      {chicken ? (
        <FriedPile position={[0.18, 0.06, 0.05]} color="#c98a45" count={18} spread={0.3} size={0.06} height={0.12} seed={33} />
      ) : (
        <Strips position={[0.18, 0, 0.05]} color={color} count={24} spread={0.32} seed={35} y={0.12} />
      )}
      <SaltadoVeg position={[0.18, 0, 0.05]} spread={0.32} seed={37} y={0.16} />
      <Greens seed={39} count={24} area={herbs(0.18, 0.05, 0.3, 0.26)} color="#3f7d24" size={0.55} />
      <Sides dish={dish} slots={[[-0.42, 0.05, -0.18, 0], [-0.25, 0.05, 0.42, 0.7], [0.5, 0.05, -0.32, 0]]} />
      <PairingGlass dish={dish} quality={quality} position={TUMBLER_LLANO} />
    </group>
  )
}

/** Tallarines: ovillo de arcos instanciados + salteado criollo. */
export function Tallarin({ dish, quality }: Props) {
  const noodles = useMemo(
    () =>
      scatter(401, 170, (rnd) => {
        const [x, z] = disc(rnd, 0, 0.45)
        const h = 0.24 * (1 - Math.hypot(x, z) / 0.5)
        return { p: [x, 0.06 + rnd() * h, z], r: [(rnd() - 0.5) * 1.2, rnd() * 6, (rnd() - 0.5) * 1.2], s: [1 + rnd() * 0.5, 1 + rnd() * 0.5, 1] }
      }),
    [],
  )
  const noodleColor = mixHex('#e2b46a', dish.primary, 0.35)
  const chicken = dish.protein === 'pollo'
  return (
    <group>
      <Plate kind="llano" tone="porcelain" />
      <SaucePool position={[0, 0.05, 0]} color={mixHex('#4a1a0c', dish.primary, 0.2)} radius={0.5} seed={43} />
      <Scatter geometry={geo.strand()} material={sauceMaterial(noodleColor, 0.32)} items={noodles} castShadow />
      {chicken ? (
        <FriedPile position={[0.05, 0.16, 0]} color="#cf9450" count={12} spread={0.3} size={0.055} height={0.06} seed={45} />
      ) : (
        <Strips position={[0.05, 0.08, 0]} color={PROTEIN_COLOR.res!} count={18} spread={0.3} seed={47} y={0.14} />
      )}
      <SaltadoVeg position={[0, 0.06, 0]} spread={0.34} seed={49} y={0.16} />
      <Greens seed={51} count={22} area={herbs(0, 0, 0.32, 0.3)} color="#3f7d24" size={0.55} />
      <PairingGlass dish={dish} quality={quality} position={TUMBLER_LLANO} />
    </group>
  )
}

/** Arroz chaufa o arroz con mariscos: cerro de arroz teñido con "pintas". */
export function Arroz({ dish, quality }: Props) {
  const seafood = dish.protein === 'mariscos'
  const chaufa = /chaufa/i.test(dish.name) || !seafood
  const bits = useMemo(() => {
    const b: { color: string; count: number; size: number; kind?: 'bead' | 'chunk' | 'ring' }[] = [
      { color: '#5f9e35', count: 46, size: 0.017 },
      { color: '#d23a2a', count: 20, size: 0.016, kind: 'chunk' },
    ]
    if (chaufa) b.push({ color: '#f2c94a', count: 34, size: 0.03, kind: 'chunk' }, { color: '#7fbf4a', count: 26, size: 1, kind: 'ring' })
    if (dish.protein === 'pollo') b.push({ color: '#e2b27a', count: 30, size: 0.045, kind: 'chunk' })
    if (dish.protein === 'res') b.push({ color: '#4e2414', count: 26, size: 0.045, kind: 'chunk' })
    return b
  }, [chaufa, dish.protein])
  return (
    <group>
      <Plate kind="llano" tone={chaufa ? 'charcoal' : 'porcelain'} />
      <TintedRice position={[0, 0.05, 0]} r={0.62} h={0.34} seed={61} color={dish.primary} grains={1300} bits={bits} />
      {seafood && (
        <>
          <Shrimps position={[0, 0.32, 0]} count={6} spread={0.3} seed={63} y={0} />
          <Rings position={[0, 0.3, 0]} count={6} spread={0.32} seed={65} y={0} />
          <Mussel position={[-0.32, 0.26, 0.24]} rotation={[0.3, 0.6, 0.2]} />
          <Mussel position={[0.34, 0.24, -0.2]} rotation={[0.3, -0.8, -0.2]} />
          {!chaufa && <Sarza position={[0.05, 0.3, 0.05]} spread={0.12} seed={67} />}
        </>
      )}
      <Greens seed={69} count={16} area={herbs(0, 0, 0.35, 0.33)} color="#3f8a2a" size={0.6} />
      <Sides dish={dish} slots={[[0.62, 0.08, 0.36, 0], [-0.62, 0.08, 0.36, 0]]} skip={['huevo']} />
      <PairingGlass dish={dish} quality={quality} position={TUMBLER_LLANO} />
    </group>
  )
}

/* ───────────────────────────── Guisos / picantes ───────────────────────────── */

export function Guiso({ dish, quality }: Props) {
  const p = dish.protein
  return (
    <group>
      <Plate kind="hondo" tone="porcelain" />
      <SaucePool position={[0.12, 0.03, 0.06]} color={dish.primary} radius={0.52} wobble={0.08} seed={71} rough={0.14} />
      <mesh geometry={sauceMoundGeometry()} material={sauceMaterial(dish.primary, 0.16)} position={[0.12, 0.04, 0.06]} scale={[1.15, 0.45, 1.05]} receiveShadow />
      {p === 'camaron' && <Shrimps position={[0.14, 0.12, 0.06]} count={9} spread={0.28} seed={73} y={0} />}
      {p === 'mariscos' && <Seafood protein="mariscos" position={[0.12, 0.1, 0.06]} spread={0.28} seed={75} y={0} cooked />}
      {p === 'res' && (
        <>
          <Strips position={[0.14, 0, 0.06]} color="#4e2010" count={20} spread={0.28} seed={77} y={0.12} />
          <SaltadoVeg position={[0.14, 0, 0.06]} spread={0.28} seed={78} y={0.15} />
        </>
      )}
      {p === 'pescado' && (
        <>
          <mesh geometry={slabGeometry('fishfillet', 0.62, 0.32, 3, 0.012, 0.04)} material={friedMaterial('#efd9b4')} position={[0.12, 0.1, 0.06]} rotation={[0, 0.35, 0]} castShadow />
          <OnionPile position={[0.12, 0.17, 0.06]} spread={0.2} seed={79} color="#b25478" />
          <Scatter geometry={geo.wedge()} material={sauceMaterial('#cf2f28', 0.2)} items={tomatoTop} castShadow />
        </>
      )}
      <Greens seed={81} count={14} area={herbs(0.14, 0.06, 0.28, 0.2)} color="#3f8a2a" size={0.6} />
      <Sides dish={dish} slots={[[-0.42, 0.04, -0.16, 0], [-0.3, 0.06, 0.38, 0]]} />
      <PairingGlass dish={dish} quality={quality} position={TUMBLER_HONDO} />
    </group>
  )
}
const tomatoTop: Placement[] = [
  { p: [0.0, 0.22, 0.02], r: [0.4, 1, 0], s: [1, 1, 1] },
  { p: [0.22, 0.21, 0.12], r: [0.2, 2.2, 0.3], s: [1, 1, 1] },
  { p: [0.16, 0.22, -0.06], r: [0.6, 4, 0], s: [1, 1, 1] },
]
const sauceMoundGeometry = () =>
  cached('geo:hk:saucemound', () => {
    const g = new THREE.SphereGeometry(0.34, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2)
    const pos = g.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i)
      const z = pos.getZ(i)
      pos.setY(i, pos.getY(i) * (0.6 + fbm(x * 6, 0, z * 6, 2) * 0.6))
    }
    g.computeVertexNormals()
    return g
  })

/* ───────────────────────────── Carnes ───────────────────────────── */

export function Bistec({ dish, quality }: Props) {
  const chicken = dish.protein === 'pollo'
  const mat = chicken ? grillMaterial('#c98b48', '#4a2410') : grillMaterial('#5e2614', '#1a0805')
  const thick = /churrasco/i.test(dish.name)
  const onions = dish.sides.includes('cebolla')
  return (
    <group>
      <Plate kind="llano" tone="porcelain" />
      <mesh
        geometry={slabGeometry(chicken ? 'pechuga' : thick ? 'churrasco' : 'bisteck', chicken ? 0.62 : 0.78, chicken ? 0.42 : 0.52, 9, 0.02, thick ? 0.07 : 0.035)}
        material={mat}
        position={[0.12, 0.08, 0.04]}
        rotation={[0.04, 0.4, 0.03]}
        castShadow
        receiveShadow
      />
      {onions && <OnionPile position={[0.12, 0.16, 0.04]} spread={0.26} seed={91} color="#dcb36e" />}
      <SaucePool position={[0.12, 0.05, 0.04]} color={chicken ? '#7a4a20' : '#3a1208'} radius={0.44} seed={93} />
      <Flakes seed={95} count={14} area={herbs(0.12, 0.04, 0.25, 0.16)} color="#f3e8d8" />
      <Sides dish={dish} slots={LLANO_SLOTS} skip={['cebolla']} />
      <PairingGlass dish={dish} quality={quality} position={TUMBLER_LLANO} />
    </group>
  )
}

/** Milanesa / apanado: chuleta grande con costra de pan rallado. */
export function Apanado({ dish, quality }: Props) {
  return (
    <group>
      <Plate kind="llano" tone="porcelain" />
      <mesh
        geometry={slabGeometry('apanado', 0.9, 0.6, 21, 0.03, 0.03)}
        material={breadedMaterial(dish.primary)}
        position={[0.1, 0.075, 0.02]}
        rotation={[0.03, -0.35, 0.02]}
        castShadow
        receiveShadow
      />
      <Lime position={[0.42, 0.14, 0.12]} rotation={[0.6, 0.4, 0.3]} />
      <Sides dish={dish} slots={[[-0.44, 0.05, -0.28, 0], [-0.35, 0.05, 0.42, 0.6], [0.5, 0.05, -0.36, 0.3]]} skip={['limon']} />
      <PairingGlass dish={dish} quality={quality} position={TUMBLER_LLANO} />
    </group>
  )
}

/* ───────────────────────────── Pescados ───────────────────────────── */

export function Filete({ dish, quality }: Props) {
  const sauce = dish.sides.includes('salsa')
  const garlic = /ajo/i.test(dish.name)
  return (
    <group>
      <Plate kind="llano" tone="porcelain" />
      {sauce && <SaucePool position={[0.12, 0.05, 0.04]} color={dish.secondary} radius={0.5} wobble={0.1} seed={101} rough={0.12} />}
      <mesh
        geometry={slabGeometry('filete', 0.86, 0.36, 13, 0.014, 0.04)}
        material={friedMaterial(dish.primary)}
        position={[0.12, 0.08, 0.04]}
        rotation={[0.02, 0.45, 0.02]}
        castShadow
        receiveShadow
      />
      {sauce && <mesh geometry={sauceMoundGeometry()} material={sauceMaterial(dish.secondary, 0.12)} position={[0.12, 0.12, 0.04]} scale={[1.05, 0.12, 0.45]} rotation={[0, 0.45, 0]} />}
      {garlic && <Flakes seed={103} count={30} area={herbs(0.12, 0.04, 0.24, 0.17)} color="#f6edd3" />}
      <Greens seed={105} count={18} area={herbs(0.12, 0.04, 0.26, 0.17)} color="#3f8a2a" size={0.5} />
      <Sides dish={dish} slots={[[-0.44, 0.05, -0.26, 0], [-0.3, 0.05, 0.44, 0.6], [0.52, 0.05, 0.36, 0]]} />
      <PairingGlass dish={dish} quality={quality} position={TUMBLER_LLANO} />
    </group>
  )
}

/** Pescado entero frito, dorado, con cortes en el lomo. */
export function PescadoFrito({ dish, quality }: Props) {
  return (
    <group>
      <Plate kind="llano" tone="porcelain" />
      <group position={[0.1, 0.12, 0.02]} rotation={[0, 0.35, 0]}>
        <mesh geometry={fishBodyGeometry()} material={friedMaterial(dish.primary)} castShadow receiveShadow />
        <mesh geometry={fishTailGeometry()} material={friedMaterial(mixHex(dish.primary, '#5a2a10', 0.35))} position={[-0.56, 0, 0]} castShadow />
        <mesh geometry={shared.sphere()} material={sauceMaterial('#f4efe6', 0.2)} position={[0.42, 0.045, 0.06]} scale={0.026} />
        <mesh geometry={shared.sphere()} material={sauceMaterial('#111111', 0.1)} position={[0.43, 0.05, 0.075]} scale={0.014} />
      </group>
      <Sides dish={dish} slots={[[0.38, 0.05, 0.42, 0], [-0.4, 0.05, 0.4, 0.4], [-0.42, 0.05, -0.32, 0]]} />
      <PairingGlass dish={dish} quality={quality} position={TUMBLER_LLANO} />
    </group>
  )
}
const fishBodyGeometry = () =>
  cached('geo:hk:fishbody', () => {
    const g = new THREE.SphereGeometry(1, 64, 32)
    const pos = g.attributes.position
    const col: number[] = []
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i)
      let y = pos.getY(i)
      let z = pos.getZ(i)
      const taper = (1 - Math.pow(Math.max(0, -x), 2) * 0.82) * (1 - Math.pow(Math.max(0, x), 3) * 0.6)
      y *= 0.12 * taper
      z *= 0.19 * taper
      const X = x * 0.56
      const score = y > 0.02 ? Math.max(0, Math.sin(X * 34) - 0.82) * 4 : 0
      y -= score * 0.012
      if (y < -0.05) y = -0.05 + (y + 0.05) * 0.3
      pos.setXYZ(i, X, y, z)
      const n = fbm(X * 12, y * 12, z * 12, 2)
      const s = 0.82 + n * 0.8 - score * 0.35 + (x > 0.62 ? -0.12 : 0)
      col.push(s, s * 0.95, s * 0.88)
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
    g.computeVertexNormals()
    return g
  })
const fishTailGeometry = () =>
  cached('geo:hk:fishtail', () => {
    const s = new THREE.Shape()
    s.moveTo(0.06, 0)
    s.quadraticCurveTo(-0.08, 0.1, -0.16, 0.2)
    s.quadraticCurveTo(-0.11, 0, -0.16, -0.2)
    s.quadraticCurveTo(-0.08, -0.1, 0.06, 0)
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.015, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 2 })
    g.rotateX(-Math.PI / 2)
    const pos = g.attributes.position
    const col: number[] = []
    for (let i = 0; i < pos.count; i++) col.push(0.9, 0.86, 0.8)
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
    g.computeVertexNormals()
    return g
  })

/* ───────────────────────────── Ceviche / jalea / frituras ───────────────────────────── */

export function Ceviche({ dish, quality, mini = false }: Props & { mini?: boolean }) {
  const onions = useMemo(
    () =>
      scatter(501, 56, (rnd) => {
        const [x, z] = disc(rnd, 0, 0.3, 0.04, 0.02)
        const s = 0.7 + rnd() * 0.5
        return { p: [x, 0.26 + rnd() * 0.16, z], r: [(rnd() - 0.5) * 1.4, rnd() * 6, (rnd() - 0.5) * 1.4], s: [s, s, s] }
      }),
    [],
  )
  const chili = useMemo(
    () =>
      scatter(503, 8, (rnd) => {
        const [x, z] = disc(rnd, 0, 0.28, 0.04, 0.02)
        return { p: [x, 0.34 + rnd() * 0.08, z], r: [rnd() * 6, rnd() * 6, 0], s: [0.026, 0.009, 0.026] }
      }),
    [],
  )
  const spicy = /sacachispa/i.test(dish.name)
  return (
    <group>
      <Plate kind="hondo" tone="porcelain" />
      <SaucePool position={[0, 0.03, 0]} color={mixHex('#e6dcc2', dish.secondary, spicy ? 0.35 : 0.14)} radius={0.5} wobble={0.08} seed={505} rough={0.06} />
      <Seafood protein={dish.protein === 'ninguna' ? 'pescado' : dish.protein} position={[0.04, 0.02, 0.02]} spread={0.34} seed={507} y={0.08} />
      <Scatter geometry={geo.julienne()} material={onionMaterial('#a4507a')} items={onions} castShadow />
      <Scatter geometry={shared.sphere()} material={sauceMaterial(spicy ? '#c8231c' : '#d9402a', 0.2)} items={chili} />
      <Greens seed={509} count={26} area={herbs(0.04, 0.02, 0.28, 0.36)} color="#3f8a2a" size={0.75} />
      {dish.sides.includes('chicharron') && <FriedPile position={[0.08, 0.26, 0.0]} color="#cf9a48" count={6} spread={0.16} size={0.06} height={0.02} seed={511} />}
      {dish.sides.includes('lechuga') && <Lettuce position={[-0.42, 0.24, -0.42]} rotation={[-0.75, 0.7, 0.1]} scale={0.95} />}
      {dish.sides.includes('camote') && <Camote position={[0.46, 0.11, 0.24]} rotation={[0, -0.6, 0]} />}
      {dish.sides.includes('choclo') && <Choclo position={[-0.4, 0.08, 0.36]} rotation={[0, 0.5, 0]} />}
      {!mini && <PairingGlass dish={dish} quality={quality} position={TUMBLER_HONDO} />}
    </group>
  )
}

export function Jalea({ dish, quality, mini = false }: Props & { mini?: boolean }) {
  const mix = dish.protein === 'mariscos' || mini
  return (
    <group>
      <Plate kind="llano" tone="porcelain" />
      <FriedPile position={[0.05, 0.05, 0.0]} color={dish.primary || '#d9a23e'} count={mix ? 26 : 34} spread={0.4} size={0.1} height={0.26} seed={601} />
      {mix && <Rings position={[0.05, 0.12, 0]} count={12} spread={0.36} seed={603} fried y={0.06} />}
      {mix && <Shrimps position={[0.05, 0.18, 0]} count={6} spread={0.3} seed={605} y={0.06} fried />}
      <Sarza position={[0.08, 0.28, 0.02]} spread={0.2} seed={607} scale={1.25} />
      {!mini && <Sides dish={dish} slots={[[-0.46, 0.05, 0.3, 0.3], [0.5, 0.05, 0.32, 0], [-0.4, 0.05, -0.36, 0]]} skip={['sarza']} />}
      {mini && <YucaSticks position={[-0.42, 0.05, 0.3]} rotation={[0, 0.8, 0]} />}
      {!mini && <PairingGlass dish={dish} quality={quality} position={TUMBLER_LLANO} />}
    </group>
  )
}

/** Chicharrón de cerdo, pescado, calamar, mariscos o pollo; también pollo frito en presas. */
export function Chicharron({ dish, quality }: Props) {
  const p = dish.protein
  return (
    <group>
      <Plate kind="llano" tone="porcelain" />
      {p === 'calamar' && <Rings position={[0.1, 0.05, 0]} count={22} spread={0.34} seed={701} fried y={0.04} />}
      {p === 'presa' && <Presas color={dish.primary} />}
      {p === 'mariscos' && (
        <>
          <FriedPile position={[0.1, 0.05, 0]} color={dish.primary} count={14} spread={0.32} size={0.07} height={0.14} seed={703} />
          <Rings position={[0.1, 0.08, 0]} count={8} spread={0.3} seed={705} fried y={0.04} />
          <Shrimps position={[0.1, 0.12, 0]} count={4} spread={0.24} seed={707} y={0.04} fried />
        </>
      )}
      {(p === 'cerdo' || p === 'pescado' || p === 'pollo') && (
        <FriedPile
          position={[0.1, 0.05, 0]}
          color={dish.primary}
          count={p === 'cerdo' ? 12 : 22}
          spread={0.34}
          size={p === 'cerdo' ? 0.12 : 0.075}
          height={0.18}
          seed={p === 'cerdo' ? 709 : 711}
        />
      )}
      <Sides dish={dish} slots={[[-0.44, 0.05, 0.28, 0.3], [0.26, 0.12, 0.12, 0], [0.52, 0.05, 0.36, 0], [-0.42, 0.05, -0.36, 0]]} />
      <PairingGlass dish={dish} quality={quality} position={TUMBLER_LLANO} />
    </group>
  )
}

function Presas({ color }: { color: string }) {
  const items = useMemo<Placement[]>(
    () => [
      { p: [0.1, 0.15, -0.12], r: [0, 0.4, 0.15], s: [0.24, 0.13, 0.17] },
      { p: [0.3, 0.14, 0.12], r: [0, -0.6, -0.1], s: [0.2, 0.12, 0.15] },
      { p: [-0.1, 0.13, 0.14], r: [0, 1.2, 0.1], s: [0.21, 0.12, 0.15] },
    ],
    [],
  )
  return (
    <>
      <Scatter geometry={friedChunkLarge()} material={breadedMaterial(color)} items={items} castShadow />
      <mesh geometry={pieces.disc()} material={matte('#f1e7d6', 0.5)} position={[-0.25, 0.13, 0.26]} rotation={[0, 0, 1.3]} scale={[0.02, 0.14, 0.02]} />
    </>
  )
}
const friedChunkLarge = () =>
  cached('geo:hk:presa', () => {
    const g = new THREE.IcosahedronGeometry(1, 5)
    const pos = g.attributes.position
    const col: number[] = []
    const v = new THREE.Vector3()
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i)
      const n = fbm(v.x * 4, v.y * 4, v.z * 4, 3)
      v.multiplyScalar(1 + n * 0.35)
      if (v.y < -0.4) v.y = -0.4
      pos.setXYZ(i, v.x, v.y, v.z)
      const s = 0.8 + n * 0.8
      col.push(s, s * 0.96, s * 0.9)
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
    g.computeVertexNormals()
    return g
  })

/** Torrejas: tortitas fritas con camarón y cebolla china. */
export function Torreja({ dish, quality }: Props) {
  const patties = useMemo<Placement[]>(
    () => [
      { p: [0.0, 0.08, -0.12], r: [0.05, 0.3, 0.04], s: [1, 1, 1] },
      { p: [0.28, 0.1, 0.1], r: [0.12, 1.2, -0.06], s: [0.9, 1, 0.9] },
      { p: [-0.08, 0.12, 0.2], r: [-0.08, 2, 0.1], s: [0.85, 1, 0.85] },
    ],
    [],
  )
  return (
    <group>
      <Plate kind="llano" tone="porcelain" />
      <Scatter geometry={pattyGeometry()} material={friedMaterial(dish.primary)} items={patties} castShadow />
      {dish.protein === 'camaron' && <Shrimps position={[0.08, 0.16, 0.05]} count={4} spread={0.22} seed={801} y={0} fried />}
      <Sides dish={dish} slots={[[-0.45, 0.05, -0.22, 0], [0.48, 0.05, -0.34, 0], [0.42, 0.05, 0.42, 0]]} />
      <PairingGlass dish={dish} quality={quality} position={TUMBLER_LLANO} />
    </group>
  )
}
const pattyGeometry = () =>
  cached('geo:hk:patty', () => {
    const g = new THREE.CylinderGeometry(0.22, 0.23, 0.06, 40, 3)
    const pos = g.attributes.position
    const col: number[] = []
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i)
      const y = pos.getY(i)
      const z = pos.getZ(i)
      const a = Math.atan2(z, x)
      const n = fbm(x * 14, y * 14, z * 14, 3)
      const k = 1 + Math.sin(a * 5) * 0.06 + n * 0.25
      pos.setXYZ(i, x * k, y + (y > 0 ? n * 0.05 : 0), z * k)
      const s = 0.85 + n * 1.1
      const green = n > 0.18 ? 1 : 0
      col.push(s * (green ? 0.55 : 1), s * (green ? 0.9 : 0.97), s * (green ? 0.45 : 0.9))
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
    g.computeVertexNormals()
    return g
  })

/* ───────────────────────────── Huevos, entradas ───────────────────────────── */

export function Tortilla({ dish, quality }: Props) {
  const p = dish.protein
  const bitColor = p === 'verduras' ? '#5f9e35' : p === 'queso' ? '#f6e7a8' : p === 'res' ? '#5a2614' : '#e8743b'
  const bits = useMemo(
    () =>
      scatter(901, 40, (rnd) => {
        const [x, z] = disc(rnd, 0, 0.42)
        const s = 0.02 + rnd() * 0.015
        return { p: [x, 0.155, z * 0.8], r: [rnd() * 6, rnd() * 6, 0], s: [s, s * 0.5, s] }
      }),
    [],
  )
  return (
    <group>
      <Plate kind="llano" tone="porcelain" />
      <mesh geometry={omeletteGeometry()} material={friedMaterial(dish.primary)} position={[0, 0.06, 0]} castShadow receiveShadow />
      <Scatter geometry={shared.crumb()} material={sauceMaterial(bitColor, 0.4)} items={bits} />
      {p === 'camaron' && <Shrimps position={[0, 0.15, 0]} count={6} spread={0.3} seed={903} y={0} />}
      <Greens seed={905} count={16} area={herbs(0, 0, 0.35, 0.16)} color="#4c8f2c" size={0.5} />
      <Sides dish={dish} slots={LLANO_SLOTS} />
      <PairingGlass dish={dish} quality={quality} position={TUMBLER_LLANO} />
    </group>
  )
}
const omeletteGeometry = () =>
  cached('geo:hk:omelette', () => {
    const g = new THREE.SphereGeometry(0.5, 56, 20, 0, Math.PI * 2, 0, Math.PI / 2)
    const pos = g.attributes.position
    const col: number[] = []
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i)
      const y = pos.getY(i)
      const z = pos.getZ(i)
      const n = fbm(x * 7, y * 7, z * 7, 3)
      pos.setXYZ(i, x * (1 + n * 0.06), y * 0.17 + n * 0.02, z * 0.82)
      const s = 0.9 + n * 0.8 - (y < 0.1 ? 0.1 : 0)
      col.push(s, s * 0.95, s * 0.82)
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
    g.computeVertexNormals()
    return g
  })

export function Huancaina({ dish, quality }: Props) {
  const yuca = dish.protein === 'yuca'
  const slices = useMemo<Placement[]>(
    () =>
      Array.from({ length: 5 }, (_, i) => {
        const a = (i / 5) * Math.PI * 2
        return { p: [Math.cos(a) * 0.22, 0.09 + i * 0.006, Math.sin(a) * 0.22], r: [0.15, -a, 0.1], s: [0.2, 0.05, 0.17] }
      }),
    [],
  )
  return (
    <group>
      <Plate kind="llano" tone="porcelain" />
      {dish.sides.includes('lechuga') && <Lettuce position={[-0.1, 0.07, -0.12]} rotation={[-1.45, 0.2, 0]} scale={1.25} />}
      {yuca ? (
        <YucaSticks position={[0, 0.03, 0]} count={6} rotation={[0, 0.5, 0]} />
      ) : (
        <Scatter geometry={pieces.disc()} material={matte('#efd06a', 0.6)} items={slices} castShadow />
      )}
      <mesh geometry={sauceMoundGeometry()} material={sauceMaterial(dish.primary, 0.14)} position={[0, 0.1, 0]} scale={[1.25, 0.32, 1.25]} castShadow />
      {yuca && <FriedPile position={[0, 0.16, 0]} color="#f6f1e4" count={8} spread={0.25} size={0.05} height={0.04} seed={911} />}
      {dish.sides.includes('huevo') && (
        <>
          <EggHalf position={[-0.12, 0.2, 0.08]} rotation={[-0.3, 0.6, 0]} size={0.11} />
          <EggHalf position={[0.16, 0.2, -0.05]} rotation={[-0.3, -0.6, 0]} size={0.11} />
        </>
      )}
      {!yuca && <Olive position={[0.02, 0.24, 0.02]} />}
      <Greens seed={913} count={10} area={herbs(0, 0, 0.2, 0.22)} color="#3f8a2a" size={0.5} />
      <PairingGlass dish={dish} quality={quality} position={TUMBLER_LLANO} />
    </group>
  )
}

export function Croqueta({ dish, quality }: Props) {
  return (
    <group>
      <Plate kind="llano" tone="porcelain" />
      <mesh geometry={croquetaGeometry()} material={breadedMaterial(dish.primary)} position={[0.12, 0.14, 0.02]} rotation={[0, 0.5, 0]} castShadow receiveShadow />
      <Sides dish={dish} slots={[[0.25, 0.05, 0.42, 0], [-0.42, 0.05, -0.12, 0]]} />
      <PairingGlass dish={dish} quality={quality} position={TUMBLER_LLANO} />
    </group>
  )
}
const croquetaGeometry = () =>
  cached('geo:hk:croqueta', () => {
    const g = new THREE.SphereGeometry(1, 48, 32)
    const pos = g.attributes.position
    const col: number[] = []
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i)
      let y = pos.getY(i)
      const z = pos.getZ(i)
      const n = fbm(x * 3, y * 3, z * 3, 3)
      y = y * 0.14 * (1 + n * 0.2)
      if (y < -0.08) y = -0.08 + (y + 0.08) * 0.3
      pos.setXYZ(i, x * 0.32 * (1 + n * 0.1), y, z * 0.2 * (1 + n * 0.1))
      const s = 0.85 + n * 0.7
      col.push(s, s * 0.95, s * 0.88)
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
    g.computeVertexNormals()
    return g
  })

export function Ensalada({ dish, quality }: Props) {
  const palta = dish.protein === 'palta'
  const leaves = useMemo<Placement[]>(
    () =>
      Array.from({ length: 6 }, (_, i) => {
        const a = (i / 6) * Math.PI * 2
        return { p: [Math.cos(a) * 0.22, 0.16, Math.sin(a) * 0.22], r: [-1.0, -a + Math.PI / 2, 0], s: [0.95, 0.95, 0.95] }
      }),
    [],
  )
  const avocado = useMemo(
    () =>
      scatter(1001, palta ? 26 : 0, (rnd) => {
        const [x, z] = disc(rnd, 0, 0.32)
        return { p: [x, 0.17 + rnd() * 0.1, z], r: [rnd() * 6, rnd() * 6, rnd() * 6], s: [1, 1, 1] }
      }),
    [palta],
  )
  const cucumbers = useMemo(
    () =>
      scatter(1003, palta ? 0 : 7, (rnd) => {
        const [x, z] = disc(rnd, 0, 0.3)
        return { p: [x, 0.24 + rnd() * 0.05, z], r: [(rnd() - 0.5) * 0.8, 0, (rnd() - 0.5) * 0.8], s: [0.055, 0.015, 0.055] }
      }),
    [palta],
  )
  const tomatoes = useMemo(
    () =>
      scatter(1005, palta ? 8 : 10, (rnd) => {
        const [x, z] = disc(rnd, 0, 0.3)
        return { p: [x, 0.22 + rnd() * 0.08, z], r: [rnd() * 6, rnd() * 6, rnd() * 6], s: [1.2, 1.2, 1.2] }
      }),
    [palta],
  )
  return (
    <group>
      <Plate kind="hondo" tone="porcelain" />
      {!palta && <Scatter geometry={geo.lettuce()} material={sauceMaterial('#6aa431', 0.42, true)} items={leaves} castShadow />}
      {palta && <Lettuce position={[0, 0.1, 0]} rotation={[-1.5, 0, 0]} scale={1.2} />}
      <Scatter geometry={pieces.potatoCube()} material={sauceMaterial('#a9c94a', 0.35)} items={avocado} castShadow />
      <Scatter geometry={pieces.disc()} material={sauceMaterial('#d9e6b0', 0.35)} items={cucumbers} castShadow />
      <Scatter geometry={geo.wedge()} material={sauceMaterial('#d1302a', 0.2)} items={tomatoes} castShadow />
      {palta && <OnionPile position={[0, 0.24, 0]} spread={0.2} seed={1007} color="#b8577e" />}
      <Lime position={[0.42, 0.16, 0.3]} rotation={[0.8, 0, 0.3]} />
      <PairingGlass dish={dish} quality={quality} position={TUMBLER_HONDO} />
    </group>
  )
}

export function Tamal({ dish, quality }: Props) {
  return (
    <group>
      <Plate kind="llano" tone="porcelain" />
      <mesh geometry={leafGeometry()} material={sauceMaterial('#3f6e2a', 0.35, true)} position={[0.05, 0.06, 0]} rotation={[0, 0.3, 0]} receiveShadow />
      <mesh geometry={tamalGeometry()} material={friedMaterial(dish.primary)} position={[0.05, 0.12, 0]} rotation={[0, 0.3, 0]} castShadow />
      <Olive position={[0.12, 0.2, 0.0]} color="#2a1420" />
      <EggHalf position={[-0.06, 0.19, 0.04]} rotation={[-0.2, 0.3, 0]} size={0.07} />
      <Sides dish={dish} slots={[[0.45, 0.05, 0.4, 0], [-0.45, 0.05, 0.36, 0]]} />
      <PairingGlass dish={dish} quality={quality} position={TUMBLER_LLANO} />
    </group>
  )
}
const leafGeometry = () =>
  cached('geo:hk:leaf', () => {
    const g = new THREE.PlaneGeometry(1.0, 0.62, 24, 12)
    g.rotateX(-Math.PI / 2)
    const pos = g.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i)
      const z = pos.getZ(i)
      pos.setY(i, Math.pow(Math.abs(z) / 0.31, 2) * 0.08 + Math.sin(x * 9) * 0.006)
    }
    g.computeVertexNormals()
    return g
  })
const tamalGeometry = () =>
  cached('geo:hk:tamal', () => {
    const g = new THREE.BoxGeometry(0.62, 0.14, 0.34, 20, 6, 12)
    const pos = g.attributes.position
    const col: number[] = []
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i)
      const y = pos.getY(i)
      const z = pos.getZ(i)
      const rx = 1 - Math.pow(Math.abs(x) / 0.31, 6) * 0.25
      const rz = 1 - Math.pow(Math.abs(y) / 0.07, 2) * 0.15
      const n = fbm(x * 10, y * 10, z * 10, 2)
      pos.setXYZ(i, x, y * rx + n * 0.012, z * rz * rx)
      const s = 0.88 + n * 0.6
      col.push(s, s * 0.96, s * 0.85)
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
    g.computeVertexNormals()
    return g
  })

/** Sándwich: pan francés abierto con el relleno y la tapa inclinada. */
export function Sandwich({ dish }: Props) {
  const p = dish.protein
  return (
    <group>
      <Plate kind="llano" tone="porcelain" />
      <group position={[0.05, 0.03, 0.05]} rotation={[0, 0.25, 0]} scale={1.3}>
        <mesh geometry={breadGeometry()} material={breadMaterial()} scale={[1.6, 0.55, 1.4]} castShadow receiveShadow />
        <group position={[0, 0.06, 0]}>
          {dish.sides.includes('lechuga') && <Lettuce position={[0, 0.0, 0]} rotation={[-1.5, 0, 0]} scale={0.9} />}
          {p === 'pollo' && <FriedPile position={[0, 0, 0]} color="#efdcb8" count={20} spread={0.24} size={0.045} height={0.05} seed={1101} />}
          {p === 'queso' && <mesh geometry={pieces.cheeseCube()} material={matte('#f4ead0', 0.6)} position={[0, 0.03, 0]} scale={[4.2, 0.6, 2.6]} castShadow />}
          {p === 'res' && dish.name.includes('BISTECK') && (
            <mesh geometry={slabGeometry('sandbistec', 0.5, 0.3, 4, 0.01, 0.025)} material={grillMaterial('#5e2614', '#1a0805')} position={[0, 0.0, 0]} castShadow />
          )}
          {p === 'res' && !dish.name.includes('BISTECK') && <Strips position={[0, -0.06, 0]} color="#5a2614" count={12} spread={0.2} seed={1103} y={0.06} />}
          {p === 'cerdo' && <FriedPile position={[0, 0, 0]} color="#b9692e" count={9} spread={0.2} size={0.07} height={0.05} seed={1105} />}
          {dish.sides.includes('camote') && <mesh geometry={pieces.disc()} material={sauceMaterial('#ef8a35', 0.35)} position={[0.14, 0.07, 0.04]} rotation={[0.2, 0, 0.1]} scale={[0.1, 0.03, 0.08]} />}
          {dish.sides.includes('sarza') && <Sarza position={[0, 0.04, 0]} spread={0.18} seed={1107} />}
          {dish.sides.includes('cebolla') && <OnionPile position={[0, 0.05, 0]} spread={0.18} seed={1109} color="#b8577e" />}
        </group>
        <mesh geometry={breadGeometry()} material={breadMaterial()} position={[-0.02, 0.2, -0.3]} rotation={[0.85, 0, 0.05]} scale={[1.55, 0.6, 1.3]} castShadow />
      </group>
    </group>
  )
}

/* ───────────────────────────── Mariscos especiales ───────────────────────────── */

export function Olivo({ dish, quality }: Props) {
  const slices = useMemo<Placement[]>(
    () =>
      Array.from({ length: 9 }, (_, i) => {
        const a = (i / 9) * Math.PI * 2
        const r = 0.36 + (i % 2) * 0.06
        return { p: [Math.cos(a) * r, 0.07, Math.sin(a) * r], r: [0.06, -a, 0.04], s: [1, 1, 1] }
      }),
    [],
  )
  return (
    <group>
      <Plate kind="llano" tone="porcelain" />
      {slices.map((sl, i) => (
        <group key={i} position={sl.p} rotation={sl.r}>
          <Slice position={[0, 0, 0]} r={0.11} h={0.022} outer="#8e3c55" inner="#f3e4e2" />
          <mesh geometry={geo.cap()} material={sauceMaterial(dish.primary, 0.12)} position={[0.012, 0.0125, 0]} scale={0.075} />
        </group>
      ))}
      <Scatter geometry={shared.sphere()} material={sauceMaterial(dish.secondary, 0.1)} items={slices.map((s) => ({ p: [s.p[0] * 0.72, 0.06, s.p[2] * 0.72], s: [0.025, 0.012, 0.025] }))} />
      <Olive position={[0, 0.09, 0]} color="#2a1420" />
      <Olive position={[0.06, 0.09, 0.06]} color="#2a1420" />
      <Lime position={[0.1, 0.1, -0.08]} rotation={[0.9, 0.3, 0.2]} />
      <Greens seed={1201} count={10} area={herbs(0, 0, 0.4, 0.1)} color="#3f8a2a" size={0.5} />
      <PairingGlass dish={dish} quality={quality} position={TUMBLER_LLANO} />
    </group>
  )
}

/* ───────────────────────────── Sopas y sudados ───────────────────────────── */

export function Sopa({ dish, quality }: Props) {
  const p = dish.protein
  const noodles = useMemo(
    () =>
      scatter(1301, dish.sides.includes('fideos') ? 40 : 0, (rnd) => {
        const [x, z] = disc(rnd, 0, 0.42)
        return { p: [x, 0.33, z], r: [Math.PI / 2 + (rnd() - 0.5) * 0.3, 0, rnd() * 6], s: [0.9, 0.9, 0.7] }
      }),
    [dish.sides],
  )
  const veg = useMemo(
    () =>
      scatter(1303, 18, (rnd) => {
        const [x, z] = disc(rnd, 0, 0.42)
        return { p: [x, 0.335, z], r: [rnd() * 6, rnd() * 6, rnd() * 6], s: [0.7, 0.7, 0.7] }
      }),
    [],
  )
  const fat = useMemo(
    () =>
      scatter(1305, 26, (rnd) => {
        const [x, z] = disc(rnd, 0, 0.45)
        const s = 0.012 + rnd() * 0.02
        return { p: [x, 0.338, z], s: [s, 0.003, s] }
      }),
    [],
  )
  return (
    <group>
      <group scale={[0.92, 1, 0.92]}>
        <Plate kind="llano" tone="porcelain" />
      </group>
      <mesh geometry={bowlGeometry()} material={ceramicMaterial('porcelain')} position={[0, 0.04, 0]} castShadow receiveShadow />
      <mesh geometry={brothGeometry()} material={sauceMaterial(dish.primary, 0.08)} position={[0, 0.33, 0]} />
      <Scatter geometry={shared.sphere()} material={sauceMaterial(mixHex(dish.primary, '#ffd070', 0.4), 0.05)} items={fat} />
      <Scatter geometry={geo.strand()} material={sauceMaterial('#f1dfa8', 0.35)} items={noodles} />
      <Scatter geometry={pieces.potatoCube()} material={sauceMaterial('#f0d77a', 0.4)} items={veg.slice(0, 7)} />
      <Scatter geometry={pieces.potatoCube()} material={sauceMaterial('#e8792a', 0.35)} items={veg.slice(7, 12)} />
      <Scatter geometry={shared.lowSphere()} material={sauceMaterial('#5f9e35', 0.3)} items={veg.slice(12).map((v) => ({ ...v, s: [0.025, 0.025, 0.025] }))} />
      {p === 'camaron' && <Shrimps position={[0, 0.34, 0]} count={5} spread={0.3} seed={1307} y={0} />}
      {p === 'pescado' && <Seafood protein="pescado" position={[0, 0.28, 0]} spread={0.3} seed={1309} y={0.03} cooked />}
      {(p === 'pollo' || p === 'res') && <FriedPile position={[0, 0.31, 0]} color={p === 'pollo' ? '#f0dcb8' : '#6b3420'} count={8} spread={0.3} size={0.05} height={0.01} seed={1311} />}
      {dish.sides.includes('huevo') && <EggHalf position={[0.12, 0.36, -0.08]} rotation={[-0.1, 0.4, 0]} size={0.12} />}
      <Greens seed={1313} count={18} area={herbs(0, 0, 0.36, 0.35)} color="#3f8a2a" size={0.6} />
      <PairingGlass dish={dish} quality={quality} position={[0.8, 0.142, -0.62]} />
    </group>
  )
}
const bowlGeometry = () =>
  cached('geo:hk:bowl', () => {
    const pts = [
      [0.0, 0.0], [0.28, 0.0], [0.3, 0.02], [0.32, 0.05], [0.5, 0.18], [0.6, 0.32], [0.63, 0.4], [0.61, 0.41], [0.57, 0.36], [0.46, 0.2], [0.28, 0.07], [0.0, 0.06],
    ].map(([x, y]) => new THREE.Vector2(x, y))
    const g = new THREE.LatheGeometry(new THREE.SplineCurve(pts).getPoints(80), 96)
    g.computeVertexNormals()
    return g
  })
const brothGeometry = () =>
  cached('geo:hk:broth', () => {
    const g = new THREE.CircleGeometry(0.565, 64)
    g.rotateX(-Math.PI / 2)
    return g
  })

/** Sudado / parihuela en cazuela de barro. */
export function Cazuela({ dish, quality }: Props) {
  const p = dish.protein
  return (
    <group>
      <mesh geometry={potGeometry()} material={matte('#7a3a1e', 0.6)} castShadow receiveShadow />
      <mesh geometry={brothGeometry()} material={sauceMaterial(mixHex(dish.primary, '#3a0e06', 0.25), 0.06)} position={[0, 0.24, 0]} scale={[1.6, 1, 1.6]} />
      <mesh geometry={pieces.disc()} material={matte('#5e2a14', 0.6)} position={[-1.02, 0.28, 0]} scale={[0.12, 0.04, 0.2]} castShadow />
      <mesh geometry={pieces.disc()} material={matte('#5e2a14', 0.6)} position={[1.02, 0.28, 0]} scale={[0.12, 0.04, 0.2]} castShadow />
      <Scatter geometry={shared.sphere()} material={sauceMaterial(mixHex(dish.primary, '#ffd27a', 0.45), 0.05)} items={brothFat} />
      {(p === 'pescado' || p === 'mariscos') && (
        <>
          <mesh geometry={slabGeometry('sudadofish', 0.62, 0.28, 17, 0.01, 0.05)} material={friedMaterial('#f1e2cc')} position={[-0.05, 0.25, -0.12]} rotation={[0.04, 0.5, 0]} castShadow />
          <mesh geometry={slabGeometry('sudadofish2', 0.5, 0.24, 23, 0.01, 0.05)} material={friedMaterial('#b9a48c')} position={[0.28, 0.25, 0.18]} rotation={[0.05, -0.8, 0]} castShadow />
        </>
      )}
      <Scatter geometry={pieces.potatoCube()} material={sauceMaterial('#efd06a', 0.4)} items={brothPotato} castShadow />
      {p === 'mariscos' && (
        <>
          <Shrimps position={[-0.3, 0.3, 0.25]} count={4} spread={0.18} seed={1401} y={0} />
          <Rings position={[0.32, 0.27, 0.3]} count={5} spread={0.18} seed={1403} y={0} />
          <Mussel position={[-0.45, 0.3, -0.2]} rotation={[0.2, 0.5, 0.1]} />
          <Mussel position={[0.5, 0.3, -0.18]} rotation={[0.2, -0.7, -0.1]} />
          <Mussel position={[0.1, 0.32, 0.42]} rotation={[0.25, 2.2, 0.1]} />
        </>
      )}
      <OnionPile position={[0.0, 0.26, 0.0]} spread={0.55} seed={1405} color="#b25478" />
      <OnionPile position={[0.1, 0.28, -0.1]} spread={0.45} seed={1406} color="#c46a8c" />
      <Scatter geometry={geo.wedge()} material={sauceMaterial('#cf2f28', 0.2)} items={cazuelaTomato} castShadow />
      <Greens seed={1407} count={22} area={herbs(0, 0, 0.5, 0.33)} color="#3f8a2a" size={0.7} />
      {dish.sides.includes('limon') && <Lime position={[0.6, 0.32, 0.3]} rotation={[0.9, 0, 0.2]} />}
      <PairingGlass dish={dish} quality={quality} position={[0.95, -0.02, -0.75]} />
    </group>
  )
}
const brothFat: Placement[] = Array.from({ length: 30 }, (_, i) => {
  const a = i * 2.39
  const r = 0.15 + ((i * 37) % 70) / 100
  const k = 0.015 + (i % 4) * 0.008
  return { p: [Math.cos(a) * r, 0.245, Math.sin(a) * r], s: [k, 0.003, k] }
})
const brothPotato: Placement[] = [
  { p: [-0.55, 0.26, 0.2], r: [0.2, 0.5, 0], s: [1.6, 1.4, 1.6] },
  { p: [0.55, 0.26, -0.35], r: [0.1, 1.5, 0.2], s: [1.6, 1.4, 1.6] },
  { p: [-0.1, 0.26, 0.6], r: [0.3, 2.5, 0], s: [1.5, 1.4, 1.5] },
]
const cazuelaTomato: Placement[] = [
  { p: [-0.2, 0.33, -0.3], r: [0.4, 1, 0], s: [1.2, 1.2, 1.2] },
  { p: [0.3, 0.33, 0.05], r: [0.2, 2.2, 0.3], s: [1.2, 1.2, 1.2] },
  { p: [-0.35, 0.33, 0.1], r: [0.6, 4, 0], s: [1.2, 1.2, 1.2] },
  { p: [0.15, 0.34, 0.3], r: [0.6, 5, 0], s: [1.1, 1.1, 1.1] },
]
const potGeometry = () =>
  cached('geo:hk:pot', () => {
    const pts = [
      [0.0, -0.02], [0.6, -0.02], [0.78, 0.04], [0.92, 0.16], [0.98, 0.3], [0.97, 0.33], [0.93, 0.32], [0.88, 0.2], [0.74, 0.1], [0.55, 0.06], [0.0, 0.06],
    ].map(([x, y]) => new THREE.Vector2(x, y))
    const g = new THREE.LatheGeometry(new THREE.SplineCurve(pts).getPoints(80), 96)
    g.computeVertexNormals()
    return g
  })

/* ───────────────────────────── Combos ───────────────────────────── */

export function Combo({ dish, quality }: Props) {
  const plate = rectPlateGeometries()
  const parts = dish.parts.length ? dish.parts : (['ceviche', 'jalea'] as DishForm[])
  const trio = parts.length >= 3
  const layout: [number, number, number][] = trio
    ? [[-0.62, 0.04, 0.32], [0.62, 0.04, 0.32], [0, 0.04, -0.44]]
    : [[-0.6, 0.04, 0.02], [0.6, 0.04, 0.02]]
  const k = trio ? 0.44 : 0.48
  return (
    <group>
      <group scale={[1.08, 1, trio ? 1.45 : 1.1]}>
        <mesh geometry={plate.base} material={woodMaterial()} castShadow receiveShadow />
      </group>
      {parts.slice(0, 3).map((f, i) => (
        <group key={`${f}-${i}`} position={layout[i]} scale={k}>
          <MiniPart form={f} dish={dish} quality={quality} />
        </group>
      ))}
    </group>
  )
}
const woodMaterial = () =>
  cached('mat:hk:wood', () => {
    const c = document.createElement('canvas')
    c.width = 512
    c.height = 256
    const ctx = c.getContext('2d')!
    ctx.fillStyle = '#6b4126'
    ctx.fillRect(0, 0, 512, 256)
    for (let i = 0; i < 90; i++) {
      ctx.strokeStyle = `rgba(${i % 2 ? 40 : 140},${i % 2 ? 22 : 90},${i % 2 ? 10 : 50},0.25)`
      ctx.lineWidth = 1 + (i % 4)
      ctx.beginPath()
      const y = (i * 37) % 256
      ctx.moveTo(0, y)
      ctx.bezierCurveTo(160, y + 8, 340, y - 8, 512, y + 4)
      ctx.stroke()
    }
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.75 })
  })

function MiniPart({ form, dish, quality }: { form: DishForm; dish: Dish; quality: Quality }) {
  const base: Dish = { ...dish, protein: 'mariscos', sides: ['camote', 'choclo', 'lechuga'], pairing: '' }
  switch (form) {
    case 'ceviche':
      return <Ceviche dish={{ ...base, secondary: '#E8743B' }} quality={quality} mini />
    case 'jalea':
      return <Jalea dish={{ ...base, primary: '#D9A23E', sides: ['yuca', 'sarza'] }} quality={quality} mini />
    case 'arroz':
      return <Arroz dish={{ ...base, name: 'ARROZ CON MARISCOS', primary: '#E8A133', sides: [] }} quality={quality} />
    case 'chicharron':
      return <Chicharron dish={{ ...base, protein: 'pescado', primary: '#D9A441', sides: [] }} quality={quality} />
    case 'causa':
      return <Causa dish={{ ...base, primary: '#F2B705' }} quality={quality} />
    default:
      return null
  }
}

export { Bread, Camote, Choclo, FriedEgg, Fries, Platano, Salad, Slice, TomatoHalf }
