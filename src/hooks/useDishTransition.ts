import { useEffect } from 'react'
import gsap from 'gsap'
import { Color } from 'three'
import { runtime } from '../state/runtime'
import { selectActiveDish, selectActiveIndex, useStore } from '../state/store'

/**
 * Coreografía del cambio de plato (stagger ~80ms):
 *  (1) t=0      → color primario/secundario del shader, luces de acento y UI (0.85s power3.inOut)
 *  (2) t=0.08s  → la escena 3D reordena la formación con física spring
 *  (3) t=0.16s  → textos, badges y precio entran (lo maneja cada componente de UI)
 */
export function useDishTransition() {
  const dish = useStore(selectActiveDish)
  const index = useStore(selectActiveIndex)

  useEffect(() => {
    const p = new Color(dish.primary)
    const s = new Color(dish.secondary)
    const root = document.documentElement
    const tl = gsap.timeline()
    tl.to(runtime.colors.primary, { r: p.r, g: p.g, b: p.b, duration: 0.85, ease: 'power3.inOut' }, 0)
    tl.to(runtime.colors.secondary, { r: s.r, g: s.g, b: s.b, duration: 0.85, ease: 'power3.inOut' }, 0)
    root.style.setProperty('--c1', dish.primary)
    root.style.setProperty('--c2', dish.secondary)

    return () => {
      tl.kill()
    }
  }, [dish.primary, dish.secondary])

  useEffect(() => {
    const call = gsap.delayedCall(0.08, () => {
      if (runtime.sceneActiveIndex !== index) runtime.kick = 1
      runtime.sceneActiveIndex = index
    })
    return () => {
      call.kill()
    }
  }, [index])
}
