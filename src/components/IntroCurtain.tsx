import { useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'

/* Telón de entrada: marca + línea de carga; se levanta y descubre la portada. */

const reduced = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Retardo de la animación de la portada para que arranque cuando el telón se levanta. */
export const introDelay = () => (reduced() ? 0.15 : 1.25)

export function IntroCurtain() {
  const [done, setDone] = useState(reduced)
  const ref = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const el = ref.current
    if (!el || done) return
    const tl = gsap.timeline({ onComplete: () => setDone(true) })
    tl.fromTo(el.querySelectorAll('[data-in]'), { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.6, ease: 'power3.out', stagger: 0.08 }, 0.05)
    tl.fromTo(el.querySelector('[data-line]'), { scaleX: 0 }, { scaleX: 1, duration: 0.95, ease: 'power2.inOut' }, 0.1)
    tl.to(el.querySelectorAll('[data-in]'), { opacity: 0, y: -12, duration: 0.35, ease: 'power2.in' }, 1.02)
    tl.to(el, { yPercent: -100, duration: 0.95, ease: 'expo.inOut' }, 1.12)
    return () => {
      tl.kill()
    }
  }, [done])

  if (done) return null
  return (
    <div ref={ref} className="fixed inset-0 z-[80] grid place-items-center bg-ink" aria-hidden>
      <div className="text-center">
        <p className="font-display text-[clamp(2rem,5vw,3.4rem)] font-semibold tracking-[0.2em] text-bone" data-in>
          BRASA <span className="italic text-[color:var(--ca)]">&amp;</span> SAL
        </p>
        <p className="mt-2 font-grotesk text-[10px] tracking-[0.46em] text-ash" data-in>
          COCINA CONTEMPORÁNEA
        </p>
        <div className="mx-auto mt-7 h-px w-44 overflow-hidden bg-white/12" data-in>
          <div className="h-full origin-[left_center] bg-[color:var(--ca)]" data-line />
        </div>
      </div>
    </div>
  )
}
