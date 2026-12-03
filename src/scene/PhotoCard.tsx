import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three-stdlib'
import { resolveImage, type Dish } from '../data/dishes'
import { PHOTO_CARD } from './anchors'

/* ──────────────────────────────────────────────────────────────────────────
 *  PhotoCard — presentación "foto": la fotografía real del plato montada en
 *  una cartela 3D (marco de piedra oscura, impresión con clearcoat y filo de
 *  luz en el color del plato). Funciona con fotos opacas (recorte "cover") y
 *  con PNG recortados con transparencia (se centran sobre un fondo cálido).
 * ────────────────────────────────────────────────────────────────────────── */

const { width: W, height: H, tiltX, lift } = PHOTO_CARD
const TEX_W = 1280
const TEX_H = Math.round((TEX_W * H) / W)

function roundedRect(w: number, h: number, r: number) {
  const s = new THREE.Shape()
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
  const g = new THREE.ShapeGeometry(s, 12)
  // UV normalizadas 0..1 sobre el rectángulo
  const pos = g.attributes.position
  const uv = new Float32Array(pos.count * 2)
  for (let i = 0; i < pos.count; i++) {
    uv[i * 2] = (pos.getX(i) - x) / w
    uv[i * 2 + 1] = (pos.getY(i) - y) / h
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  return g
}

// Geometrías compartidas por todas las cartelas
let shared: { photo: THREE.BufferGeometry; rim: THREE.BufferGeometry; frame: THREE.BufferGeometry } | null = null
function geometries() {
  if (!shared) {
    shared = {
      photo: roundedRect(W, H, 0.07),
      rim: roundedRect(W + 0.035, H + 0.035, 0.085),
      frame: new RoundedBoxGeometry(W + 0.16, H + 0.16, 0.07, 4, 0.05) as unknown as THREE.BufferGeometry,
    }
  }
  return shared
}

function paintPlaceholder(ctx: CanvasRenderingContext2D, primary: string, text: string) {
  const g = ctx.createRadialGradient(TEX_W * 0.5, TEX_H * 0.45, 10, TEX_W * 0.5, TEX_H * 0.5, TEX_W * 0.65)
  g.addColorStop(0, '#2b1f19')
  g.addColorStop(0.55, '#140f0d')
  g.addColorStop(1, '#090807')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, TEX_W, TEX_H)
  ctx.globalAlpha = 0.22
  ctx.fillStyle = primary
  ctx.beginPath()
  ctx.ellipse(TEX_W / 2, TEX_H * 0.78, TEX_W * 0.34, TEX_H * 0.12, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.globalAlpha = 1
  if (text) {
    ctx.fillStyle = 'rgba(239,231,220,0.55)'
    ctx.font = '500 34px "Space Grotesk", system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText(text, TEX_W / 2, TEX_H / 2)
  }
}

function hasTransparency(img: HTMLImageElement) {
  try {
    const c = document.createElement('canvas')
    c.width = 16
    c.height = 16
    const ctx = c.getContext('2d')!
    ctx.drawImage(img, 0, 0, 16, 16)
    const d = ctx.getImageData(0, 0, 16, 16).data
    // esquinas transparentes → PNG recortado
    return [0, 15, 240, 255].some((i) => d[i * 4 + 3] < 200)
  } catch {
    return false
  }
}

export function PhotoCard({ dish }: { dish: Dish }) {
  const src = resolveImage(dish.image)
  const geo = geometries()

  const { texture, canvas } = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = TEX_W
    canvas.height = TEX_H
    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    texture.anisotropy = 8
    return { texture, canvas }
  }, [])

  const materials = useMemo(
    () => ({
      photo: new THREE.MeshPhysicalMaterial({
        map: texture,
        roughness: 0.42,
        clearcoat: 0.8,
        clearcoatRoughness: 0.14,
        envMapIntensity: 0.55,
      }),
      rim: new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }),
      frame: new THREE.MeshStandardMaterial({ color: '#15110e', roughness: 0.55, metalness: 0.35, envMapIntensity: 0.8 }),
    }),
    [texture],
  )

  useEffect(() => {
    materials.rim.color.set(dish.primary).multiplyScalar(1.6)
  }, [dish.primary, materials])

  useEffect(() => {
    const ctx = canvas.getContext('2d')!
    paintPlaceholder(ctx, dish.primary, src ? 'CARGANDO FOTO…' : 'SIN FOTO')
    texture.needsUpdate = true
    if (!src) return
    let alive = true
    const img = new Image()
    if (/^https?:/i.test(src)) img.crossOrigin = 'anonymous'
    img.onload = () => {
      if (!alive) return
      const cut = hasTransparency(img)
      const ia = img.width / img.height
      const ca = TEX_W / TEX_H
      if (cut) {
        // PNG recortado: "contain" con margen sobre fondo cálido + sombra suave
        paintPlaceholder(ctx, dish.primary, '')
        const pad = 0.9
        let w = TEX_W * pad
        let h = w / ia
        if (h > TEX_H * pad) {
          h = TEX_H * pad
          w = h * ia
        }
        ctx.save()
        ctx.shadowColor = 'rgba(0,0,0,0.55)'
        ctx.shadowBlur = 40
        ctx.shadowOffsetY = 18
        ctx.drawImage(img, (TEX_W - w) / 2, (TEX_H - h) / 2 + TEX_H * 0.02, w, h)
        ctx.restore()
      } else {
        // foto opaca: "cover" centrado
        let sw = img.width
        let sh = img.height
        if (ia > ca) sw = img.height * ca
        else sh = img.width / ca
        ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, 0, 0, TEX_W, TEX_H)
        // viñeta sutil para integrarla con la escena
        const v = ctx.createRadialGradient(TEX_W / 2, TEX_H / 2, TEX_H * 0.45, TEX_W / 2, TEX_H / 2, TEX_W * 0.62)
        v.addColorStop(0, 'rgba(0,0,0,0)')
        v.addColorStop(1, 'rgba(0,0,0,0.38)')
        ctx.fillStyle = v
        ctx.fillRect(0, 0, TEX_W, TEX_H)
      }
      texture.needsUpdate = true
    }
    img.onerror = () => {
      if (!alive) return
      paintPlaceholder(ctx, dish.primary, 'NO SE PUDO CARGAR LA FOTO')
      texture.needsUpdate = true
    }
    img.src = src
    return () => {
      alive = false
    }
  }, [src, dish.primary, canvas, texture])

  useEffect(
    () => () => {
      texture.dispose()
      materials.photo.dispose()
      materials.rim.dispose()
      materials.frame.dispose()
    },
    [texture, materials],
  )

  return (
    <group position={[0, lift, 0]} rotation={[tiltX, 0, 0]}>
      <mesh geometry={geo.frame} material={materials.frame} castShadow receiveShadow />
      <mesh geometry={geo.rim} material={materials.rim} position={[0, 0, 0.036]} />
      <mesh geometry={geo.photo} material={materials.photo} position={[0, 0, 0.04]} />
      {/* reverso: la misma foto para cuando la cartela gira (sección 05) */}
      <mesh geometry={geo.rim} material={materials.rim} position={[0, 0, -0.036]} rotation={[0, Math.PI, 0]} />
      <mesh geometry={geo.photo} material={materials.photo} position={[0, 0, -0.04]} rotation={[0, Math.PI, 0]} />
    </group>
  )
}
