import { useEffect, useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { pad } from '../data/copy'
import { actions, selectActiveDish, selectActiveIndex, useStore, DRAFT_ID } from '../state/store'
import { DishThumb } from './DishThumb'

/* ──────────────────────────────────────────────────────────────────────────
 *  MenuSelector — cambia el plato activo y con él: escena 3D, luces,
 *  shader de fondo, notas de cata, precio y maridaje.
 *  Los textos entran en el paso (3) del stagger: y 12 → 0, opacity 0 → 1.
 * ────────────────────────────────────────────────────────────────────────── */

/** Ficha del plato, compuesta como una entrada de carta impresa. */
export function DishCard() {
  const dish = useStore(selectActiveDish)
  const ref = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const tween = gsap.fromTo(
      el.querySelectorAll('[data-anim]'),
      { y: 12, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.8, ease: 'expo.out', stagger: 0.07, delay: 0.16 },
    )
    return () => {
      tween.kill()
    }
  }, [dish.id])

  const meta = [dish.category, dish.badge !== 'NINGUNO' ? dish.badge : null, dish.id === DRAFT_ID ? 'BORRADOR' : null].filter(Boolean)

  return (
    <article ref={ref} className="pe relative w-full wide:max-w-[392px]" aria-live="polite">
      <span className="scrim" aria-hidden />
      <div className="flex items-start gap-4" data-anim>
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-grotesk text-[10px] font-semibold tracking-[0.22em]">
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: dish.primary }} aria-hidden />
            {meta.map((m, i) => (
              <span key={m} className={i === 0 ? 'text-[color:var(--ca)]' : 'text-bone/70'}>
                {i > 0 && <span className="mr-2.5 text-white/25">/</span>}
                {m}
              </span>
            ))}
          </p>
          <h3 className="display mt-2 text-[clamp(1.75rem,min(2.8vw,6.4svh),2.75rem)] text-white">{dish.name || 'NUEVO PLATO'}</h3>
        </div>
        {dish.image && (
          <span className="hidden shrink-0 sm:block short:hidden">
            <DishThumb dish={dish} size={68} className="rounded-full" />
          </span>
        )}
      </div>
      <p className="mt-2 line-clamp-2 text-[13.5px] leading-relaxed text-bone/80 sm:line-clamp-none sm:text-[14px]" data-anim>
        {dish.subtitle || 'Describe el plato desde el panel MANAGE.'}
      </p>

      <dl className="hairline mt-4 grid grid-cols-[auto_auto_1fr] border-y py-3" data-anim>
        <div className="pr-5">
          <dt className="fact-label">TIEMPO:</dt>
          <dd className="mt-1 font-grotesk text-[12.5px] font-semibold tracking-[0.08em] text-bone">{dish.time || '—'}</dd>
        </div>
        <div className="hairline border-l px-5">
          <dt className="fact-label">PRECIO:</dt>
          <dd className="mt-1 font-grotesk text-[12.5px] font-semibold tracking-[0.08em] text-bone">{dish.price || '—'}</dd>
        </div>
        <div className="hairline min-w-0 border-l pl-5">
          <dt className="fact-label">PERFIL:</dt>
          <dd className="mt-1 truncate font-grotesk text-[11.5px] font-semibold tracking-[0.1em] text-[color:var(--ca)]">
            {dish.profile || '—'}
          </dd>
        </div>
      </dl>

      {dish.ingredients.length > 0 && (
        <p className="mt-3 hidden text-[13px] leading-relaxed text-bone/75 sm:block short:hidden" data-anim>
          <span className="fact-label mr-2">INGREDIENTES</span>
          {dish.ingredients.join(' · ')}
        </p>
      )}
      {dish.pairing && (
        <p className="mt-2 hidden text-[13px] leading-relaxed text-bone/75 sm:block" data-anim>
          <span className="fact-label mr-2 !text-[color:var(--ca)]">MARIDAJE</span>
          {dish.pairing}
        </p>
      )}
    </article>
  )
}

/** Selector para pantallas apaisadas: la carta impresa. Una línea por plato con número,
 *  nombre, línea de puntos y precio; una regla de latón marca el plato en escena. */
export function DishIndex() {
  const view = useStore((s) => s.view)
  const index = useStore(selectActiveIndex)
  const list = useRef<HTMLDivElement>(null)

  // si la carta es larga, mantener visible la línea activa dentro de la lista
  useEffect(() => {
    const el = list.current
    const row = el?.children[index] as HTMLElement | undefined
    if (!el || !row) return
    if (row.offsetTop < el.scrollTop) el.scrollTop = row.offsetTop
    else if (row.offsetTop + row.offsetHeight > el.scrollTop + el.clientHeight) el.scrollTop = row.offsetTop + row.offsetHeight - el.clientHeight
  }, [index, view.length])

  const arrow =
    'grid h-9 w-9 place-items-center rounded-full border border-white/20 text-bone transition-colors hover:border-white/55 hover:bg-white/[0.06]'

  return (
    <div className="pe relative w-[clamp(250px,25vw,340px)]">
      <span className="scrim scrim-center" aria-hidden />
      <div className="hairline flex items-end justify-between border-b pb-2.5">
        <p className="font-display text-[30px] leading-none text-white [font-variant-numeric:lining-nums_tabular-nums] short:text-[26px]" aria-hidden>
          {pad(index + 1)} <span className="text-[0.6em] text-ash">/ {pad(view.length)}</span>
        </p>
        <div className="flex gap-1.5">
          <button type="button" onClick={() => actions.step(-1)} className={arrow} aria-label="Plato anterior">
            <svg width="12" height="12" viewBox="0 0 14 14" aria-hidden><path d="M9 2L4 7l5 5" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" /></svg>
          </button>
          <button type="button" onClick={() => actions.step(1)} className={arrow} aria-label="Plato siguiente">
            <svg width="12" height="12" viewBox="0 0 14 14" aria-hidden><path d="M5 2l5 5-5 5" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" /></svg>
          </button>
        </div>
      </div>
      <div
        ref={list}
        role="tablist"
        aria-label="Platos de la carta"
        aria-orientation="vertical"
        data-lenis-prevent
        className="no-scrollbar mt-1 max-h-[min(46svh,330px)] overflow-y-auto"
      >
        {view.map((d, i) => {
          const active = i === index
          return (
            <button
              key={d.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => actions.setActive(d.id)}
              className={`group flex h-[clamp(26px,4.4svh,34px)] w-full items-baseline gap-2.5 text-left transition-colors duration-300 ${
                active ? 'text-white' : 'text-bone/55 hover:text-bone'
              }`}
            >
              <span
                className={`h-px shrink-0 self-center bg-[color:var(--ca)] transition-[width] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${active ? 'w-4' : 'w-0'}`}
                aria-hidden
              />
              <span className={`font-grotesk text-[10px] font-semibold tracking-[0.14em] ${active ? 'text-[color:var(--ca)]' : 'text-ash'}`}>{pad(i + 1)}</span>
              <span className="truncate font-grotesk text-[11px] font-semibold tracking-[0.16em]">{d.name || 'NUEVO PLATO'}</span>
              <span className="mb-[3px] min-w-[14px] flex-1 self-end border-b border-dotted border-white/25" aria-hidden />
              <span className="shrink-0 font-grotesk text-[10.5px] tracking-[0.06em] [font-variant-numeric:tabular-nums]">{d.price}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

/** Selector para vertical (móvil y tablet): miniaturas en fila; la activa se despliega con número y nombre. */
export function MenuSelector() {
  const view = useStore((s) => s.view)
  const index = useStore(selectActiveIndex)
  const list = useRef<HTMLDivElement>(null)

  // mantener visible la miniatura activa sin mover el scroll de la página
  useEffect(() => {
    const el = list.current
    const tab = el?.children[index] as HTMLElement | undefined
    if (!el || !tab) return
    const t = window.setTimeout(() => {
      const target = tab.offsetLeft - (el.clientWidth - tab.offsetWidth) / 2
      el.scrollTo({ left: Math.max(0, target), behavior: 'smooth' })
    }, 260)
    return () => window.clearTimeout(t)
  }, [index, view.length])

  const arrow =
    'grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/15 bg-black/40 text-bone transition-colors hover:border-white/45 hover:bg-white/10'

  return (
    <div className="pe mx-auto flex w-full max-w-[640px] items-center justify-center gap-2">
      <button type="button" onClick={() => actions.step(-1)} className={arrow} aria-label="Plato anterior">
        <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden><path d="M9 2L4 7l5 5" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" /></svg>
      </button>
      <div
        ref={list}
        role="tablist"
        aria-label="Platos de la carta"
        data-lenis-prevent
        className="no-scrollbar flex min-w-0 items-center gap-1 overflow-x-auto rounded-full border border-white/10 bg-black/50 p-1"
      >
        {view.map((d, i) => {
          const active = i === index
          return (
            <button
              key={d.id}
              type="button"
              role="tab"
              aria-selected={active}
              aria-label={d.name || 'Nuevo plato'}
              title={d.name || 'Nuevo plato'}
              onClick={() => actions.setActive(d.id)}
              className={`group flex shrink-0 items-center rounded-full p-[3px] transition-[background,color] duration-500 ${
                active ? 'bg-bone text-ink' : 'text-bone hover:bg-white/10'
              }`}
            >
              <span className={`transition-[transform,opacity] duration-300 ${active ? '' : 'opacity-70 group-hover:scale-105 group-hover:opacity-100'}`}>
                <DishThumb dish={d} size={32} className="rounded-full" />
              </span>
              <span
                className={`flex items-center gap-2 overflow-hidden whitespace-nowrap font-grotesk text-[10.5px] font-semibold tracking-[0.16em] transition-[max-width,opacity,padding] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  active ? 'max-w-[240px] pl-2.5 pr-3.5 opacity-100' : 'max-w-0 opacity-0'
                }`}
              >
                <span className="text-ink/50">{pad(i + 1)}</span>
                {d.name || 'NUEVO PLATO'}
              </span>
            </button>
          )
        })}
      </div>
      <button type="button" onClick={() => actions.step(1)} className={arrow} aria-label="Plato siguiente">
        <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden><path d="M5 2l5 5-5 5" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" /></svg>
      </button>
      <span className="ml-1 hidden shrink-0 font-grotesk text-[11px] font-semibold tracking-[0.18em] text-bone/80 sm:block" aria-hidden>
        {pad(index + 1)} <span className="text-ash">/ {pad(view.length)}</span>
      </span>
    </div>
  )
}
