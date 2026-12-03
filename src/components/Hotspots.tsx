import { useRef, type RefObject } from 'react'
import { Html } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { Group } from 'three'
import type { Dish, DishForm } from '../data/dishes'
import { HOTSPOT_ANCHORS } from '../scene/anchors'
import { getState, selectActiveDish, setState, useStore } from '../state/store'

/* ──────────────────────────────────────────────────────────────────────────
 *  Hotspots 3D anclados a coordenadas reales de la composición.
 *  - <Html occlude> con raycast contra el propio plato: se ocultan al
 *    quedar detrás del modelo (p. ej. al inspeccionarlo 360°)
 *  - Tarjeta glassmorphism con línea conectora SVG al pasar el cursor / clic
 *  - Visibilidad modulada por la coreografía (sección 03)
 * ────────────────────────────────────────────────────────────────────────── */

export const HOTSPOT_COPY = [
  {
    title: 'INGREDIENTES',
    body: 'Lo que lleva el plato, tal como sale de la cocina de Hong Kong.',
    detail: (d: Dish) => d.ingredients.slice(0, 3).join(' · '),
  },
  {
    title: 'PORCIONES Y PRECIO',
    body: 'Elige la porción que mejor va con tu mesa: personal o familiar cuando el plato lo ofrece.',
    detail: (d: Dish) => d.portions.map((p) => `${p.label} ${p.price === null ? 'consultar' : 'S/ ' + (p.price / 100).toFixed(2)}`).join(' · '),
  },
  {
    title: 'SABOR',
    body: 'Cómo se siente en boca: acidez, sazón criolla, crocante o cremoso.',
    detail: (d: Dish) => d.profile,
  },
  {
    title: 'ACOMPÁÑALO CON',
    body: 'Una bebida de la carta que combina bien con este plato.',
    detail: (d: Dish) => d.pairing || 'Pregunta por la bebida del día.',
  },
] as const

export function Hotspots({ form, occluder }: { form: DishForm; occluder: RefObject<Group> }) {
  const anchors = HOTSPOT_ANCHORS[form]
  const dish = useStore(selectActiveDish)
  const active = useStore((s) => s.activeHotspot)
  const pinned = useRef<number | null>(null)
  const layer = useRef<(HTMLDivElement | null)[]>([])
  const lastVis = useRef(-1)

  const vis = useRef(0)
  useFrame((_, delta) => {
    // visibles solo cuando la escena 03 (Anatomía) está asentada
    const want = getState().activeLayer === 2 ? 1 : 0
    vis.current = THREE.MathUtils.damp(vis.current, want, want ? 5 : 12, Math.min(delta, 0.1))
    const v = vis.current < 0.004 ? 0 : vis.current > 0.996 ? 1 : vis.current
    if (Math.abs(v - lastVis.current) < 0.004) return
    lastVis.current = v
    layer.current.forEach((el) => {
      if (!el) return
      el.style.opacity = String(v)
      el.style.pointerEvents = v > 0.6 ? 'auto' : 'none'
      el.style.transform = `scale(${0.6 + v * 0.4})`
    })
    if (v < 0.2 && pinned.current !== null) {
      pinned.current = null
      setState({ activeHotspot: null })
    }
  })

  return (
    <>
      {anchors.map((p, i) => {
        const copy = HOTSPOT_COPY[i]
        const open = active === i
        const flip = p[0] > 0.3 // tarjetas de puntos a la derecha se abren hacia la izquierda
        return (
          <Html
            key={`${form}-${i}`}
            position={p}
            occlude={[occluder]}
            onOcclude={(hidden) => {
              const el = layer.current[i]
              if (el) el.dataset.occluded = hidden ? 'true' : 'false'
            }}
            zIndexRange={[30, 0]}
            style={{ pointerEvents: 'none' }}
          >
            <div
              ref={(el) => (layer.current[i] = el)}
              className="hotspot"
              data-open={open}
              data-flip={flip}
              style={{ opacity: 0 }}
            >
              <button
                type="button"
                className="hotspot-dot"
                aria-label={copy.title}
                aria-expanded={open}
                onPointerEnter={() => pinned.current === null && setState({ activeHotspot: i })}
                onPointerLeave={() => pinned.current === null && setState({ activeHotspot: null })}
                onFocus={() => setState({ activeHotspot: i })}
                onBlur={() => pinned.current === null && setState({ activeHotspot: null })}
                onClick={(e) => {
                  e.stopPropagation()
                  pinned.current = pinned.current === i ? null : i
                  setState({ activeHotspot: pinned.current })
                }}
              >
                <span className="hotspot-pulse" />
                <span className="hotspot-core">{String(i + 1).padStart(2, '0')}</span>
              </button>
              <svg className="hotspot-line" width="84" height="60" viewBox="0 0 84 60" aria-hidden>
                <polyline points={flip ? '84,58 56,30 0,30' : '0,58 28,30 84,30'} />
              </svg>
              <div className="hotspot-card" role="tooltip">
                <p className="font-grotesk text-[10px] tracking-label text-ash">
                  {String(i + 1).padStart(2, '0')} / 04
                </p>
                <h4 className="mt-1 font-grotesk text-[13px] font-semibold tracking-[0.14em] text-bone">{copy.title}</h4>
                <p className="mt-2 text-[13px] leading-relaxed text-bone/85">{copy.body}</p>
                <p className="mt-3 border-t border-white/10 pt-2 font-grotesk text-[11px] tracking-[0.12em] text-bone/90">
                  {copy.detail(dish)}
                </p>
              </div>
            </div>
          </Html>
        )
      })}
    </>
  )
}
