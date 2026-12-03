import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import gsap from 'gsap'

/**
 * Animación de apertura/cierre común para MENU, MANAGE y RESERVAR:
 * 0.4s power4.out, fondo con blur(12px), hijos [data-stagger] escalonados 0.05s,
 * cierre con Escape o clic fuera.
 */
export function useOverlay(
  open: boolean,
  onClose: () => void,
  opts: { from?: 'right' | 'bottom' | 'fade' } = {},
): {
  mounted: boolean
  rootRef: RefObject<HTMLDivElement>
  panelRef: RefObject<HTMLDivElement>
  backdropRef: RefObject<HTMLDivElement>
} {
  const [mounted, setMounted] = useState(open)
  const rootRef = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const backdropRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef(onClose)
  closeRef.current = onClose
  const from = opts.from ?? 'bottom'

  useEffect(() => {
    if (open) setMounted(true)
  }, [open])

  useLayoutEffect(() => {
    if (!mounted) return
    const panel = panelRef.current
    const backdrop = backdropRef.current
    if (!panel || !backdrop) return
    const fromVars =
      from === 'right' ? { xPercent: 100 } : from === 'bottom' ? { y: 40, opacity: 0 } : { opacity: 0 }
    const toVars = from === 'right' ? { xPercent: 0 } : from === 'bottom' ? { y: 0, opacity: 1 } : { opacity: 1 }
    const items = panel.querySelectorAll('[data-stagger]')
    if (open) {
      const tl = gsap.timeline()
      tl.fromTo(backdrop, { opacity: 0 }, { opacity: 1, duration: 0.4, ease: 'power4.out' }, 0)
      tl.fromTo(panel, fromVars, { ...toVars, duration: 0.42, ease: 'power4.out' }, 0)
      if (items.length)
        tl.fromTo(
          items,
          { opacity: 0, y: 14 },
          { opacity: 1, y: 0, duration: 0.4, ease: 'power3.out', stagger: 0.05 },
          0.08,
        )
      // el foco entra al diálogo (sin anillo sobre un botón); Tab continúa por su contenido
      const dialog = panel.closest<HTMLElement>('[role="dialog"]')
      dialog?.focus({ preventScroll: true })
      return () => {
        tl.kill()
      }
    } else {
      const tl = gsap.timeline({ onComplete: () => setMounted(false) })
      tl.to(backdrop, { opacity: 0, duration: 0.3, ease: 'power2.in' }, 0)
      tl.to(panel, { ...fromVars, duration: 0.32, ease: 'power3.in' }, 0)
      return () => {
        tl.kill()
      }
    }
  }, [open, mounted, from])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeRef.current()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  return { mounted, rootRef, panelRef, backdropRef }
}
