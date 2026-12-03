import { useRef, type ReactNode } from 'react'
import { HOTSPOT_COPY } from '../components/Hotspots'
import { StageLayer } from '../components/StageLayer'
import { pad } from '../data/copy'
import { actions, selectActiveDish, setState, useStore } from '../state/store'

const ICONS: ReactNode[] = [
  // hoja — origen
  <path key="a" d="M5 19c0-8 5-13 14-14-1 9-6 14-14 14zm0 0l7-7" />,
  // llama — técnica
  <path key="b" d="M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4 3-7 1 2 2 3 3 3-1-3-1-5 0-7z" />,
  // balance
  <path key="c" d="M12 4v16M5 8h14M5 8l-3 6a3 3 0 0 0 6 0L5 8zm14 0l-3 6a3 3 0 0 0 6 0l-3-6M8 20h8" />,
  // copa — maridaje
  <path key="d" d="M7 3h10l-1 6a4 4 0 0 1-8 0L7 3zm5 10v7m-4 0h8" />,
]

/* 03 — ANATOMÍA DEL PLATO · cuatro lecturas enlazadas con los hotspots 3D */
export function AnatomySection() {
  const dish = useStore(selectActiveDish)
  const active = useStore((s) => s.activeHotspot)
  const enabled = useStore((s) => s.settings.hotspots)
  // lectura fijada con clic/tap (el hover solo previsualiza)
  const pinned = useRef<number | null>(null)

  const hover = (i: number | null) => {
    if (pinned.current === null) setState({ activeHotspot: i })
  }
  const toggle = (i: number) => {
    pinned.current = pinned.current === i ? null : i
    setState({ activeHotspot: pinned.current })
  }

  return (
    <StageLayer index={2} labelledBy="anatomy-title">
      <div className="layer-pad absolute inset-0 flex items-end wide:items-center">
        <div className="relative w-full max-w-[640px] wide:max-w-[430px]">
          <span className="scrim" aria-hidden />
          <p className="eyebrow" data-reveal>
            DETALLE EN ESCENA
          </p>
          <h2 id="anatomy-title" aria-label="ANATOMÍA DEL PLATO" className="display mt-2 text-[clamp(2rem,min(4.4vw,9.5svh),4.4rem)] text-white" data-reveal>
            <span aria-hidden>
              ANATOMÍA <br className="hidden wide:block" />
              <span className="italic text-bone/90">del plato</span>
            </span>
          </h2>
          <p className="mt-3 hidden text-[14.5px] leading-relaxed text-bone/80 wide:block short:hidden" data-reveal>
            Cuatro lecturas para entender cómo se construye{' '}
            <span className="font-semibold text-[color:var(--ca)]">{dish.name}</span>. Pasa el cursor sobre cada punto de la escena o elige una lectura.
          </p>

          <ol className="pe hairline mt-4 border-t wide:mt-6" data-reveal>
            {HOTSPOT_COPY.map((h, i) => {
              const on = active === i
              return (
                <li key={h.title} className="hairline border-b">
                  <button
                    type="button"
                    onMouseEnter={() => hover(i)}
                    onMouseLeave={() => hover(null)}
                    onFocus={() => hover(i)}
                    onBlur={() => hover(null)}
                    onClick={() => toggle(i)}
                    aria-expanded={on}
                    className="group flex w-full items-baseline gap-4 py-3 text-left"
                  >
                    <span className={`w-6 font-grotesk text-[11px] font-semibold tracking-[0.18em] transition-colors ${on ? 'text-[color:var(--ca)]' : 'text-ash'}`}>
                      {pad(i + 1)}
                    </span>
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden
                      className={`shrink-0 translate-y-[3px] transition-colors ${on ? 'text-[color:var(--ca)]' : 'text-bone/55'}`}
                    >
                      {ICONS[i]}
                    </svg>
                    <span className="min-w-0 flex-1">
                      <span className={`block font-grotesk text-[12px] font-semibold tracking-[0.18em] transition-colors ${on ? 'text-white' : 'text-bone/85 group-hover:text-white'}`}>
                        {h.title}
                      </span>
                      <span
                        className="grid transition-[grid-template-rows,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                        style={{ gridTemplateRows: on ? '1fr' : '0fr', opacity: on ? 1 : 0 }}
                      >
                        <span className="overflow-hidden">
                          <span className="block pt-1.5 text-[13.5px] leading-relaxed text-bone/80">{h.body}</span>
                          <span className="block pt-1 font-grotesk text-[10.5px] tracking-[0.14em] text-[color:var(--ca)]">{h.detail(dish)}</span>
                        </span>
                      </span>
                    </span>
                    <span
                      className={`h-px w-5 self-center transition-[width,background] duration-500 ${on ? 'w-9 bg-[color:var(--ca)]' : 'bg-white/30 group-hover:w-7'}`}
                      aria-hidden
                    />
                  </button>
                </li>
              )
            })}
          </ol>

          {!enabled && (
            <p className="pe mt-4 flex flex-wrap items-center gap-3 text-[13px] text-ash" data-reveal>
              Los hotspots 3D están desactivados.
              <button type="button" className="btn-ghost !py-1.5" onClick={() => actions.setSettings({ hotspots: true })}>
                ACTIVAR HOTSPOTS
              </button>
            </p>
          )}
        </div>
      </div>

    </StageLayer>
  )
}
