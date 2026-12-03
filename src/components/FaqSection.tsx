import { useRef, useState } from 'react'
import { FAQ, MENU_FOOTER, SECTIONS, pad } from '../data/copy'
import { useReveal } from '../hooks/useReveal'
import { scrollToSection } from '../state/runtime'
import { actions } from '../state/store'

/* 06 — PREGUNTAS FRECUENTES + footer.
   Es una "hoja" sólida que sube sobre la escena 3D: lectura perfecta, sin
   desenfoques, claramente separada de las escenas fijas anteriores. */
export function FaqSection() {
  const ref = useRef<HTMLElement>(null)
  const [open, setOpen] = useState<number | null>(0)
  useReveal(ref)

  return (
    <section
      id="section-6"
      ref={ref}
      aria-labelledby="faq-title"
      className="pointer-events-auto relative z-20 flex min-h-[100svh] flex-col justify-between rounded-t-[28px] border-t border-white/10 bg-ink shadow-[0_-30px_90px_rgba(0,0,0,0.65)] sm:rounded-t-[40px]"
    >
      <span className="absolute left-1/2 top-3 h-1 w-10 -translate-x-1/2 rounded-full bg-white/15" aria-hidden />

      <div className="mx-auto grid w-full max-w-[1500px] gap-10 px-5 pb-16 pt-24 sm:px-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-24 lg:px-14 lg:pt-32">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <p className="eyebrow" data-reveal>
            06 — DUDAS Y DETALLES
          </p>
          <h2 id="faq-title" aria-label="PREGUNTAS FRECUENTES" className="display mt-3 text-[clamp(2.4rem,4.6vw,4.9rem)]" data-reveal>
            PREGUNTAS
            <br />
            <span className="italic text-bone/75">frecuentes</span>
          </h2>
          <div className="mt-7 flex flex-wrap gap-3" data-reveal>
            <button type="button" className="btn-solid" onClick={actions.openReservation}>
              RESERVAR
            </button>
            <button type="button" className="btn-ghost" onClick={() => actions.openManage('CARTA')}>
              MANAGE
            </button>
          </div>
        </div>

        <ul className="hairline border-t">
          {FAQ.map((item, i) => {
            const isOpen = open === i
            return (
              <li key={item.q} className="hairline border-b" data-reveal>
                <h3>
                  <button
                    type="button"
                    className="group flex w-full items-center gap-4 py-5 text-left sm:gap-5 sm:py-6"
                    aria-expanded={isOpen}
                    aria-controls={`faq-${i}`}
                    onClick={() => setOpen(isOpen ? null : i)}
                  >
                    <span className="flex flex-1 flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-5">
                      <span className="font-grotesk text-[11px] font-semibold tracking-[0.2em] text-[color:var(--ca)]">{pad(i + 1)}</span>
                      <span className="flex-1 text-[16px] font-medium leading-snug text-bone transition-colors group-hover:text-white sm:text-[18px]">
                        {item.q}
                      </span>
                    </span>
                    <span
                      className={`grid h-9 w-9 shrink-0 place-items-center rounded-full border transition-[transform,border-color,background] duration-500 ${
                        isOpen ? 'rotate-45 border-[color:var(--ca)] bg-[color:var(--ca)] text-ink' : 'border-white/20 text-bone'
                      }`}
                      aria-hidden
                    >
                      <svg width="12" height="12" viewBox="0 0 12 12"><path d="M6 1v10M1 6h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
                    </span>
                  </button>
                </h3>
                <div
                  id={`faq-${i}`}
                  role="region"
                  className="grid transition-[grid-template-rows,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                  style={{ gridTemplateRows: isOpen ? '1fr' : '0fr', opacity: isOpen ? 1 : 0 }}
                >
                  <div className="overflow-hidden">
                    <p className="max-w-xl pb-6 text-[15px] leading-relaxed text-bone/80 sm:pl-[calc(11px*2+1.25rem)]">{item.a}</p>
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      </div>

      <footer className="hairline border-t">
        <div className="mx-auto grid max-w-[1500px] gap-10 px-5 py-12 sm:px-10 md:grid-cols-[1.2fr_1fr_1fr] lg:px-14">
          <div>
            <p className="font-display text-[32px] font-semibold tracking-[0.16em]">
              BRASA <span className="italic text-[color:var(--ca)]">&amp;</span> SAL
            </p>
            <p className="mt-1 font-grotesk text-[10px] tracking-[0.42em] text-ash">COCINA CONTEMPORÁNEA</p>
            <p className="mt-5 max-w-xs text-[14px] leading-relaxed text-bone/70">
              Fuego, tiempo y origen. Una carta viva que evoluciona cada temporada.
            </p>
          </div>
          <nav aria-label="Navegación rápida">
            <p className="field-label">NAVEGACIÓN RÁPIDA</p>
            <ul className="mt-3 space-y-2">
              {SECTIONS.map((s, i) => (
                <li key={s}>
                  <button type="button" onClick={() => scrollToSection(i)} className="py-1 text-left font-grotesk text-[12px] tracking-[0.12em] text-bone/75 transition-colors hover:text-white coarse:py-2.5">
                    {pad(i + 1)}. {s}
                  </button>
                </li>
              ))}
            </ul>
          </nav>
          <div>
            <p className="field-label">EXPERIENCIA</p>
            <ul className="mt-3 space-y-2 font-grotesk text-[12px] tracking-[0.12em] text-bone/75">
              <li><button type="button" className="hover:text-white" onClick={actions.openReservation}>RESERVAR MESA</button></li>
              <li><button type="button" className="hover:text-white" onClick={() => actions.openManage('CARTA')}>GESTIONAR CARTA</button></li>
              <li><button type="button" className="hover:text-white" onClick={actions.openMenu}>MENU</button></li>
              <li><button type="button" className="hover:text-white" onClick={() => scrollToSection(4)}>MESA PRIVADA</button></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-white/[0.07]">
          <div className="mx-auto flex max-w-[1500px] flex-col items-center justify-between gap-3 px-5 py-6 text-center font-grotesk text-[10px] tracking-[0.26em] text-ash sm:flex-row sm:px-10 lg:px-14">
            <span>{MENU_FOOTER}</span>
            <span>© {new Date().getFullYear()} BRASA &amp; SAL</span>
          </div>
        </div>
      </footer>
    </section>
  )
}
