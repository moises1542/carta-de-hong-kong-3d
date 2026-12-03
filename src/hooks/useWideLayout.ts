import { useEffect, useState } from 'react'

/** Mismo criterio que la variante `wide` de Tailwind y que la cámara 3D: encuadre apaisado. */
const QUERY = '(min-aspect-ratio: 11/10) and (min-width: 900px)'

export function useWideLayout() {
  const [wide, setWide] = useState(() => typeof window !== 'undefined' && window.matchMedia(QUERY).matches)
  useEffect(() => {
    const mq = window.matchMedia(QUERY)
    const on = () => setWide(mq.matches)
    on()
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  return wide
}
