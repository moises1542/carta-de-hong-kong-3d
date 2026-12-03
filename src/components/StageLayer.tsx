import { createContext, useContext, useLayoutEffect, useRef, type ReactNode } from 'react'
import gsap from 'gsap'
import { getState, useStore } from '../state/store'

/* ──────────────────────────────────────────────────────────────────────────
 *  StageLayer — "escena fija" de una sección.
 *
 *  La <section> ocupa 100svh en el documento (define el recorrido de scroll y
 *  el ancla #section-N), pero su contenido vive en una capa FIJA a pantalla
 *  completa. La capa entra cuando el scroll llega a su parada y sale antes de
 *  que entre la siguiente: nunca hay dos secciones en pantalla a la vez y nada
 *  pasa por debajo de la barra superior.
 *
 *  Entrada de los hijos [data-reveal]: opacity 0, y 28 → 1, 0 · 0.7s ·
 *  power3.out con stagger; salida rápida (0.3s) en el sentido del scroll.
 * ────────────────────────────────────────────────────────────────────────── */

const LayerActive = createContext(false)
export const useLayerActive = () => useContext(LayerActive)

export function StageLayer({
  index,
  labelledBy,
  className = '',
  intro,
  children,
}: {
  index: number
  labelledBy: string
  className?: string
  /** animación especial para la primera aparición (p. ej. el hero al cargar) */
  intro?: (el: HTMLElement) => void
  children: ReactNode
}) {
  const active = useStore((s) => s.activeLayer === index)
  const layer = useRef<HTMLDivElement>(null)
  const prev = useRef<boolean | null>(null)

  useLayoutEffect(() => {
    const el = layer.current
    if (!el || prev.current === active) return
    const initial = prev.current === null
    prev.current = active
    const items = el.querySelectorAll<HTMLElement>('[data-reveal]')
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    // con "reducir movimiento" los textos solo se funden, sin desplazarse
    const dir = reduced ? 0 : getState().scrollDir
    gsap.killTweensOf(el)
    gsap.killTweensOf(items)

    if (active) {
      gsap.set(el, { visibility: 'visible' })
      gsap.to(el, { opacity: 1, duration: 0.35, ease: 'power2.out' })
      if (initial && intro) {
        gsap.set(items, { opacity: 1, y: 0 })
        intro(el)
      } else {
        gsap.fromTo(
          items,
          { opacity: 0, y: 28 * dir },
          { opacity: 1, y: 0, duration: 0.7, ease: 'power3.out', stagger: 0.07, delay: 0.06 },
        )
      }
    } else if (initial) {
      gsap.set(el, { opacity: 0, visibility: 'hidden' })
      gsap.set(items, { opacity: 0 })
    } else {
      gsap.to(items, { opacity: 0, y: -22 * dir, duration: 0.3, ease: 'power2.in', stagger: 0.015 })
      gsap.to(el, {
        opacity: 0,
        duration: 0.34,
        ease: 'power2.in',
        onComplete: () => gsap.set(el, { visibility: 'hidden' }),
      })
    }
  }, [active, intro])

  return (
    <section id={`section-${index + 1}`} aria-labelledby={labelledBy} className="relative h-[100svh]">
      <div ref={layer} className={`stage-layer ${className}`} data-layer={index} data-active={active}>
        <LayerActive.Provider value={active}>{children}</LayerActive.Provider>
      </div>
    </section>
  )
}
