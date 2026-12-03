import { MENU_FOOTER, SECTIONS, pad } from '../data/copy'
import { useOverlay } from '../hooks/useOverlay'
import { scrollToSection } from '../state/runtime'
import { actions, setState, useStore } from '../state/store'
import { CloseButton, OverlayShell } from './Overlay'
import { DishThumb } from './DishThumb'
import { Brand } from './Brand'
import { CATEGORY_LABELS } from '../data/dishes'

/* MENU — overlay a pantalla completa con navegación animada y vista previa de la carta. */
export function MenuDrawer() {
  const open = useStore((s) => s.menuOpen)
  const dishes = useStore((s) => s.dishes)
  const activeId = useStore((s) => s.activeId)
  const section = useStore((s) => s.section)
  const close = () => setState({ menuOpen: false })
  const { mounted, rootRef, panelRef, backdropRef } = useOverlay(open, close, { from: 'fade' })
  if (!mounted) return null

  const go = (i: number) => {
    close()
    window.setTimeout(() => scrollToSection(i), 120)
  }

  return (
    <OverlayShell label="Menú de navegación" rootRef={rootRef} backdropRef={backdropRef} onClose={close}>
      <div
        ref={panelRef}
        className="relative z-10 flex h-full flex-col overflow-y-auto px-5 pb-6 pt-5 sm:px-10"
        data-lenis-prevent
        onClick={(e) => e.target === e.currentTarget && close()}
      >
        <div className="flex items-center justify-between" data-stagger>
          <Brand className="h-12" />
          <CloseButton onClick={close} />
        </div>

        <div className="mt-10 grid flex-1 gap-10 lg:mt-14 lg:grid-cols-[1.4fr_1fr] lg:gap-16">
          <nav aria-label="Secciones">
            <ul className="hairline border-t">
              {SECTIONS.map((title, i) => {
                const current = section === i
                return (
                  <li key={title} className="hairline border-b" data-stagger>
                    <button
                      type="button"
                      onClick={() => go(i)}
                      className="group flex w-full items-baseline gap-4 py-3 text-left sm:gap-6 sm:py-3.5"
                      aria-current={current ? 'true' : undefined}
                    >
                      <span className="w-9 font-grotesk text-[11.5px] font-semibold tracking-[0.18em] text-[color:var(--ca)]">{pad(i + 1)}.</span>
                      <span
                        className={`display text-[clamp(1.6rem,min(3.3vw,6.6svh),3.25rem)] transition-[color,transform] duration-500 group-hover:translate-x-3 group-hover:text-white lg:whitespace-nowrap ${
                          current ? 'italic text-white' : 'text-bone/65'
                        }`}
                      >
                        {title}
                      </span>
                      {current && <span className="ml-auto hidden h-px w-10 self-center bg-[color:var(--ca)] sm:block" aria-hidden />}
                    </button>
                  </li>
                )
              })}
            </ul>
          </nav>

          <aside className="flex flex-col gap-5">
            <div className="panel p-5" data-stagger>
              <p className="eyebrow">RECOMENDADOS · {pad(dishes.length)} PLATOS Y BEBIDAS EN LA CARTA</p>
              <ul className="mt-4 divide-y divide-white/[0.07]">
                {dishes.filter((d) => d.badge === 'RECOMENDADO').map((d) => (
                  <li key={d.id}>
                    <button
                      type="button"
                      onClick={() => {
                        actions.setActive(d.id)
                        go(1)
                      }}
                      className="group flex w-full items-center gap-3 py-3 text-left"
                    >
                      <DishThumb dish={d} size={40} className="rounded-full" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-grotesk text-[13px] font-semibold tracking-[0.1em] text-bone group-hover:text-white">
                          {d.name}
                        </span>
                        <span className="block truncate text-[12px] text-ash">{CATEGORY_LABELS[d.category]} · {d.group}</span>
                      </span>
                      <span className="font-grotesk text-[12px] text-bone/80">{d.price}</span>
                      {activeId === d.id && <span className="h-1.5 w-1.5 rounded-full bg-[color:var(--ca)]" aria-label="activo" />}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex flex-wrap gap-3" data-stagger>
              <button type="button" className="btn-solid" onClick={actions.openCart}>
                MI SELECCIÓN
              </button>
              <button type="button" className="btn-ghost" onClick={actions.openReservation}>
                RESERVAR MESA
              </button>
              <button type="button" className="btn-ghost" onClick={() => actions.openManage('CARTA')}>
                GESTIONAR CARTA
              </button>
            </div>
          </aside>
        </div>

        <p className="mt-10 border-t border-white/10 pt-5 text-center font-grotesk text-[10px] tracking-[0.3em] text-ash" data-stagger>
          {MENU_FOOTER}
        </p>
      </div>
    </OverlayShell>
  )
}

