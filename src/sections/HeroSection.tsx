import { useCallback } from 'react'
import gsap from 'gsap'
import { introDelay } from '../components/IntroCurtain'
import { StageLayer } from '../components/StageLayer'
import { scrollToSection } from '../state/runtime'
import { pad } from '../data/copy'
import { selectActiveDish, selectActiveIndex, useStore } from '../state/store'

/* 01 — HONG KONG, A TU MESA
   El título está partido en profundidad: "HONG KONG," vive en 3D DETRÁS del plato
   y "a tu mesa." se compone en HTML DELANTE del conjunto. */
export function HeroSection() {
  const dish = useStore(selectActiveDish)
  const index = useStore(selectActiveIndex)
  const count = useStore((s) => s.view.length)

  const intro = useCallback((el: HTMLElement) => {
    const tl = gsap.timeline({ delay: introDelay() })
    tl.from(el.querySelectorAll('[data-hero-line] > span'), { yPercent: 118, duration: 1.3, ease: 'expo.out' })
    tl.from(
      el.querySelectorAll('[data-reveal]'),
      { opacity: 0, y: 22, duration: 0.9, ease: 'power3.out', stagger: 0.09, clearProps: 'transform' },
      0.35,
    )
  }, [])

  return (
    <StageLayer index={0} labelledBy="hero-title" intro={intro}>
      <h1 id="hero-title" className="sr-only">
        HONG KONG, A TU MESA
      </h1>

      <div className="absolute inset-x-0 bottom-0 px-5 pb-20 sm:px-10 sm:pb-[4.5rem] lg:px-14 wide:pb-12">
        <div className="flex items-end justify-between gap-8">
          <div>
            <p className="eyebrow" data-reveal>
              RESTAURANT · CEVICHERÍA
            </p>
            <p
              aria-hidden
              data-hero-line
              className="display -mb-[0.12em] mt-1 overflow-hidden pb-[0.2em] pr-[0.12em] text-[clamp(2.75rem,min(7.4vw,15svh),7.6rem)] italic text-white [text-shadow:0_4px_40px_rgba(0,0,0,0.5)]"
            >
              <span className="block">a tu mesa.</span>
            </p>
            <p className="mt-3 max-w-[27rem] text-[15px] leading-relaxed text-bone/85 sm:text-[16px]" data-reveal>
              Desayunos, cocina criolla y especialidades del mar. Gira cada plato en 3D y míralo junto a su foto real.
            </p>
            <div className="pe mt-5 flex flex-wrap gap-2" data-reveal>
              <button type="button" className="btn-solid" onClick={() => scrollToSection(1)}>
                VER LA CARTA
              </button>
              <button type="button" className="btn-accent" onClick={() => scrollToSection(3)}>
                VER PROMOCIONES
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => scrollToSection(1)}
            data-reveal
            className="pe group mb-9 hidden shrink-0 text-right wide:block"
          >
            <span className="block font-grotesk text-[9.5px] font-semibold tracking-[0.24em] text-ash">
              EN ESCENA — {pad(index + 1)} / {pad(count)}
            </span>
            <span className="mt-1.5 flex items-center justify-end gap-2.5">
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: dish.primary }} aria-hidden />
              <span className="font-display text-[clamp(1.15rem,1.6vw,1.6rem)] italic leading-none text-bone transition-colors group-hover:text-white">
                {dish.name.charAt(0) + dish.name.slice(1).toLowerCase()}
              </span>
              <span className="font-grotesk text-[11.5px] font-semibold tracking-[0.1em] text-bone/80">{dish.price}</span>
            </span>
          </button>
        </div>
      </div>

      {/* invitación a deslizar: centrada, bajo el pedestal */}
      <button
        type="button"
        onClick={() => scrollToSection(1)}
        data-reveal
        className="pe absolute bottom-5 left-5 flex items-center gap-3 text-bone/80 hover:text-white sm:left-10 wide:left-1/2 wide:-translate-x-1/2 wide:flex-col wide:gap-2"
      >
        <span className="whitespace-nowrap font-grotesk text-[10px] font-semibold tracking-[0.3em]">DESLIZA PARA EXPLORAR</span>
        <span className="relative h-7 w-px overflow-hidden bg-white/15" aria-hidden>
          <span className="scroll-line absolute inset-0 bg-[color:var(--ca)]" />
        </span>
      </button>
    </StageLayer>
  )
}
