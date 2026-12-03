import { useEffect } from 'react'
import { runtime } from '../state/runtime'

/** Puntero normalizado global para parallax e inclinación magnética. */
export function usePointer() {
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      runtime.pointer.x = (e.clientX / window.innerWidth) * 2 - 1
      runtime.pointer.y = -((e.clientY / window.innerHeight) * 2 - 1)
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => window.removeEventListener('pointermove', onMove)
  }, [])
}
