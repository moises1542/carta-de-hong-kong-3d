import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { runtime } from '../state/runtime'
import { useStore } from '../state/store'

/* Cursor "GIRAR": un anillo que sigue al puntero cuando está sobre el plato 3D activo
   e invita a arrastrarlo. Solo con ratón (pointer: fine). */
export function CursorBadge() {
  const hover = useStore((s) => s.hoverDish)
  const ref = useRef<HTMLDivElement>(null)
  const label = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el || !window.matchMedia('(pointer: fine)').matches) return
    const x = gsap.quickTo(el, 'x', { duration: 0.35, ease: 'power3.out' })
    const y = gsap.quickTo(el, 'y', { duration: 0.35, ease: 'power3.out' })
    let dragging = false
    const onMove = (e: PointerEvent) => {
      x(e.clientX)
      y(e.clientY)
      if (runtime.drag.active !== dragging) {
        dragging = runtime.drag.active
        el.dataset.drag = String(dragging)
        if (label.current) label.current.textContent = dragging ? '' : '360°'
      }
    }
    const onUp = () => {
      dragging = false
      el.dataset.drag = 'false'
      if (label.current) label.current.textContent = '360°'
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerup', onUp, { passive: true })
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }
  }, [])

  return (
    <div ref={ref} className="cursor-badge" data-on={hover} data-drag="false" aria-hidden>
      <span className="cursor-badge-ring">
        <svg width="10" height="10" viewBox="0 0 10 10"><path d="M6.5 1.5L3 5l3.5 3.5" stroke="currentColor" strokeWidth="1.3" fill="none" strokeLinecap="round" /></svg>
        <span ref={label}>360°</span>
        <svg width="10" height="10" viewBox="0 0 10 10"><path d="M3.5 1.5L7 5 3.5 8.5" stroke="currentColor" strokeWidth="1.3" fill="none" strokeLinecap="round" /></svg>
      </span>
    </div>
  )
}
