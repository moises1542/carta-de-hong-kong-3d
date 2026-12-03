import { useEffect, useLayoutEffect, useMemo, useRef, type PointerEvent as RPointerEvent } from 'react'
import gsap from 'gsap'
import { pad } from '../data/copy'
import { CATEGORIES, CATEGORY_LABELS, money, resolveImage, type Category, type Dish } from '../data/dishes'
import { actions, selectActiveDish, selectActiveIndex, setState, useStore, DRAFT_ID } from '../state/store'
import { DishThumb } from './DishThumb'

/* ──────────────────────────────────────────────────────────────────────────
 *  Carta en 3D — ficha del plato, foto real al costado del modelo 3D,
 *  índice con categorías, subcategorías y búsqueda (como la carta de Hong Kong).
 * ────────────────────────────────────────────────────────────────────────── */

const SHORT: Record<Category | 'TODAS', string> = {
  TODAS: 'TODA',
  DESAYUNOS: 'DESAYUNOS',
  ESPECIALIDADES: 'MAR',
  CRIOLLOS: 'CRIOLLOS',
  BEBIDAS: 'BEBIDAS',
}

export function useSelectedPortion(dish: Dish) {
  const sel = useStore((s) => s.portionSel[dish.id] ?? 0)
  const i = Math.min(sel, dish.portions.length - 1)
  return { index: i, portion: dish.portions[i] }
}

/** Selector de porción + botón agregar. */
export function AddControls({ dish, compact = false }: { dish: Dish; compact?: boolean }) {
  const { index, portion } = useSelectedPortion(dish)
  const draft = dish.id === DRAFT_ID
  return (
    <div className={`flex flex-wrap items-center gap-2 ${compact ? '' : 'mt-4'}`}>
      {dish.portions.length > 1 && (
        <div className="seg !p-0.5" role="group" aria-label={`Porción de ${dish.name}`}>
          {dish.portions.map((p, i) => (
            <button key={p.label} type="button" aria-pressed={i === index} onClick={() => actions.setPortion(dish.id, i)} className="!px-3 !py-1.5">
              {p.label.toUpperCase()}
            </button>
          ))}
        </div>
      )}
      <button
        type="button"
        className="btn-solid !py-2"
        disabled={draft || portion.price === null}
        onClick={() => actions.addDish(dish.id, index)}
        aria-label={`Agregar ${dish.name} a mi selección`}
      >
        {portion.price === null ? 'CONSULTAR PRECIO' : <>AGREGAR · {money(portion.price)}</>}
      </button>
    </div>
  )
}

/** Ficha del plato, compuesta como una entrada de carta impresa. */
export function DishCard({ withPhoto = false }: { withPhoto?: boolean }) {
  const dish = useStore(selectActiveDish)
  const ref = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const tween = gsap.fromTo(
      el.querySelectorAll('[data-anim]'),
      { y: 12, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.8, ease: 'expo.out', stagger: 0.06, delay: 0.16 },
    )
    return () => {
      tween.kill()
    }
  }, [dish.id])

  const meta = [CATEGORY_LABELS[dish.category]?.toUpperCase(), dish.group.toUpperCase(), dish.badge !== 'NINGUNO' ? dish.badge : null, dish.id === DRAFT_ID ? 'BORRADOR' : null].filter((m, i, a): m is string => !!m && a.indexOf(m) === i)

  return (
    <article ref={ref} className="pe relative w-full wide:max-w-[392px]" aria-live="polite">
      <span className="scrim" aria-hidden />
      <div className="flex items-start gap-4" data-anim>
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-grotesk text-[10px] font-semibold tracking-[0.2em]">
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: dish.primary }} aria-hidden />
            {meta.map((m, i) => (
              <span key={m} className={i === 0 ? 'text-[color:var(--ca)]' : 'text-bone/70'}>
                {i > 0 && <span className="mr-2 text-white/25">/</span>}
                {m}
              </span>
            ))}
          </p>
          <h3 className="display mt-2 text-[clamp(1.6rem,min(2.5vw,5.6svh),2.5rem)] text-white">{dish.name || 'NUEVO PLATO'}</h3>
        </div>
        {withPhoto && dish.image && (
          <button type="button" onClick={() => setState({ photoOpen: true })} className="group relative shrink-0" aria-label="Ver la foto real en detalle">
            <DishThumb dish={dish} size={84} className="rounded-2xl" />
            <span className="absolute inset-x-0 bottom-0 rounded-b-2xl bg-black/60 py-0.5 text-center font-grotesk text-[8.5px] font-semibold tracking-[0.18em] text-bone">FOTO REAL</span>
          </button>
        )}
      </div>
      <p className="mt-2 line-clamp-2 text-[13.5px] leading-relaxed text-bone/80 sm:line-clamp-none sm:text-[14px]" data-anim>
        {dish.subtitle || 'Describe el plato desde el panel GESTIONAR.'}
      </p>

      <dl className="hairline mt-3.5 grid grid-cols-[auto_1fr] border-y py-3" data-anim>
        <div className="pr-5">
          <dt className="fact-label">PRECIO:</dt>
          <dd className="mt-1 font-grotesk text-[12.5px] font-semibold tracking-[0.06em] text-bone">{dish.price || '—'}</dd>
        </div>
        <div className="hairline min-w-0 border-l pl-5">
          <dt className="fact-label">SABOR:</dt>
          <dd className="mt-1 truncate font-grotesk text-[11.5px] font-semibold tracking-[0.1em] text-[color:var(--ca)]">{dish.profile || '—'}</dd>
        </div>
      </dl>

      {dish.ingredients.length > 0 && (
        <p className="mt-3 hidden text-[13px] leading-relaxed text-bone/75 sm:block short:hidden" data-anim>
          <span className="fact-label mr-2">LLEVA</span>
          {dish.ingredients.join(' · ')}
        </p>
      )}
      {dish.pairing && (
        <p className="mt-1.5 hidden text-[13px] leading-relaxed text-bone/75 sm:block" data-anim>
          <span className="fact-label mr-2 !text-[color:var(--ca)]">ACOMPAÑA CON</span>
          {dish.pairing}
        </p>
      )}
      <div data-anim>
        <AddControls dish={dish} />
      </div>
    </article>
  )
}

/* ───────────────────────────── Foto real al costado del 3D ───────────────────────────── */

/** Foto real del plato junto al modelo 3D: tarjeta con leve inclinación 3D según el puntero. */
export function RealPhoto() {
  const dish = useStore(selectActiveDish)
  const card = useRef<HTMLButtonElement>(null)
  const photos = dish.photos.length ? dish.photos : dish.image ? [dish.image] : []

  useLayoutEffect(() => {
    const el = card.current
    if (!el) return
    const t = gsap.fromTo(el, { opacity: 0, y: 14, rotateY: -14 }, { opacity: 1, y: 0, rotateY: 0, duration: 0.9, ease: 'expo.out', delay: 0.2 })
    return () => {
      t.kill()
    }
  }, [dish.id])

  const tilt = (e: RPointerEvent<HTMLButtonElement>) => {
    const el = card.current
    if (!el) return
    const r = el.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width - 0.5
    const y = (e.clientY - r.top) / r.height - 0.5
    gsap.to(el, { rotateY: x * 12, rotateX: -y * 10, duration: 0.5, ease: 'power3.out' })
  }
  const reset = () => card.current && gsap.to(card.current, { rotateY: 0, rotateX: 0, duration: 0.8, ease: 'expo.out' })

  return (
    <div className="pe relative [perspective:900px]">
      <button
        ref={card}
        type="button"
        onPointerMove={tilt}
        onPointerLeave={reset}
        onClick={() => photos.length && setState({ photoOpen: true })}
        disabled={!photos.length}
        className="group relative block w-full overflow-hidden rounded-[18px] border border-white/12 bg-[#120e0c] text-left shadow-[0_30px_80px_rgba(0,0,0,0.55)] [transform-style:preserve-3d]"
        aria-label={photos.length ? `Ver la foto real de ${dish.name} en detalle` : 'Este plato no tiene foto'}
      >
        <div className="relative aspect-[4/3] w-full overflow-hidden short:aspect-[16/10]">
          {photos.length ? (
            <div className="absolute inset-0 flex gap-px">
              {photos.slice(0, 3).map((p) => (
                <img
                  key={p}
                  src={resolveImage(p)}
                  alt={dish.alt || `Foto de ${dish.name}`}
                  draggable={false}
                  className="h-full min-w-0 flex-1 object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]"
                />
              ))}
            </div>
          ) : (
            <span className="absolute inset-0 grid place-items-center font-grotesk text-[10px] tracking-[0.2em] text-ash">SIN FOTO</span>
          )}
          <span className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0)_55%,rgba(0,0,0,0.65))]" aria-hidden />
          <span className="absolute left-3 top-3 rounded-full bg-black/55 px-2.5 py-1 font-grotesk text-[9px] font-semibold tracking-[0.2em] text-bone backdrop-blur">
            FOTO REAL · REFERENCIAL
          </span>
          {photos.length > 0 && (
            <span className="absolute bottom-3 right-3 flex items-center gap-1.5 rounded-full bg-bone px-2.5 py-1 font-grotesk text-[9.5px] font-semibold tracking-[0.16em] text-ink opacity-90 transition-opacity group-hover:opacity-100">
              <svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
                <circle cx="7" cy="7" r="4.5" />
                <path d="M10.5 10.5L14 14M7 5v4M5 7h4" strokeLinecap="round" />
              </svg>
              VER EN DETALLE
            </span>
          )}
        </div>
      </button>
    </div>
  )
}

/* ───────────────────────────── Filtros ───────────────────────────── */

export function CategoryTabs({ small = false }: { small?: boolean }) {
  const filter = useStore((s) => s.filter)
  const dishes = useStore((s) => s.dishes)
  return (
    <div className="no-scrollbar flex gap-1 overflow-x-auto" role="group" aria-label="Filtrar la carta por categoría" data-lenis-prevent>
      {(['TODAS', ...CATEGORIES] as const).map((c) => {
        const on = filter.category === c
        const n = c === 'TODAS' ? dishes.length : dishes.filter((d) => d.category === c).length
        return (
          <button
            key={c}
            type="button"
            aria-pressed={on}
            title={c === 'TODAS' ? 'Toda la carta' : CATEGORY_LABELS[c]}
            onClick={() => actions.setFilter({ category: c })}
            className={`shrink-0 whitespace-nowrap rounded-full border px-2 font-grotesk font-semibold tracking-[0.08em] transition-colors ${small ? 'py-1 text-[9.5px]' : 'py-1.5 text-[9.5px]'} ${
              on ? 'border-[color:var(--ca)] bg-[color:var(--ca)] text-ink' : 'border-white/15 text-bone/75 hover:border-white/40 hover:text-white'
            }`}
          >
            {SHORT[c]}{small && <span className="opacity-60"> {n}</span>}
          </button>
        )
      })}
    </div>
  )
}

function GroupChips() {
  const filter = useStore((s) => s.filter)
  const dishes = useStore((s) => s.dishes)
  const groups = useMemo(
    () => (filter.category === 'TODAS' ? [] : [...new Set(dishes.filter((d) => d.category === filter.category).map((d) => d.group))]),
    [dishes, filter.category],
  )
  if (groups.length < 2) return null
  return (
    <div className="no-scrollbar mt-2 flex gap-x-3 overflow-x-auto" role="group" aria-label="Subcategorías" data-lenis-prevent>
      {groups.map((g) => {
        const on = filter.group === g
        return (
          <button
            key={g}
            type="button"
            aria-pressed={on}
            onClick={() => actions.setFilter({ group: on ? null : g })}
            className={`shrink-0 whitespace-nowrap border-b pb-0.5 font-grotesk text-[10px] tracking-[0.1em] transition-colors ${on ? 'border-[color:var(--ca)] text-white' : 'border-transparent text-ash hover:text-bone'}`}
          >
            {g}
          </button>
        )
      })}
    </div>
  )
}

export function SearchBox() {
  const query = useStore((s) => s.filter.query)
  return (
    <label className="relative mt-2.5 flex items-center">
      <span className="sr-only">Buscar en toda la carta</span>
      <svg className="pointer-events-none absolute left-3 text-ash" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
        <circle cx="10.5" cy="10.5" r="6.5" />
        <path d="m16 16 5 5" strokeLinecap="round" />
      </svg>
      <input
        type="search"
        value={query}
        maxLength={80}
        onChange={(e) => actions.setFilter({ query: e.target.value })}
        placeholder="Busca tu plato o bebida"
        className="w-full rounded-full border border-white/12 bg-black/40 py-2 pl-9 pr-16 font-grotesk text-[12px] tracking-[0.04em] text-bone placeholder:text-ash/80 focus:border-[color:var(--ca)] focus:outline-none"
      />
      {query && (
        <button type="button" onClick={() => actions.setFilter({ query: '' })} className="absolute right-2 rounded-full px-2 py-1 font-grotesk text-[9.5px] font-semibold tracking-[0.14em] text-ash hover:text-white">
          LIMPIAR
        </button>
      )}
    </label>
  )
}

/** Índice para pantallas apaisadas: la carta impresa con filtros. */
export function DishIndex() {
  const view = useStore((s) => s.view)
  const results = useStore((s) => s.results)
  const filter = useStore((s) => s.filter)
  const index = useStore(selectActiveIndex)
  const list = useRef<HTMLDivElement>(null)
  const empty = results.length === 0

  useEffect(() => {
    const el = list.current
    const row = el?.children[index] as HTMLElement | undefined
    if (!el || !row) return
    if (row.offsetTop < el.scrollTop) el.scrollTop = row.offsetTop
    else if (row.offsetTop + row.offsetHeight > el.scrollTop + el.clientHeight) el.scrollTop = row.offsetTop + row.offsetHeight - el.clientHeight
  }, [index, view.length])

  const arrow =
    'grid h-8 w-8 place-items-center rounded-full border border-white/20 text-bone transition-colors hover:border-white/55 hover:bg-white/[0.06]'

  return (
    <div className="pe relative w-full">
      <span className="scrim scrim-center" aria-hidden />
      <div className="hairline flex items-end justify-between border-b pb-2">
        <p className="font-display text-[26px] leading-none text-white [font-variant-numeric:lining-nums_tabular-nums] short:text-[22px]" aria-hidden>
          {pad(index + 1)} <span className="text-[0.6em] text-ash">/ {pad(view.length)}</span>
        </p>
        <div className="flex gap-1.5">
          <button type="button" onClick={() => actions.step(-1)} className={arrow} aria-label="Plato anterior">
            <svg width="11" height="11" viewBox="0 0 14 14" aria-hidden><path d="M9 2L4 7l5 5" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" /></svg>
          </button>
          <button type="button" onClick={() => actions.step(1)} className={arrow} aria-label="Plato siguiente">
            <svg width="11" height="11" viewBox="0 0 14 14" aria-hidden><path d="M5 2l5 5-5 5" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" /></svg>
          </button>
        </div>
      </div>
      <div className="mt-2.5">
        <CategoryTabs />
        <GroupChips />
        <SearchBox />
      </div>
      {empty ? (
        <div className="mt-3 rounded-xl border border-white/10 p-3 text-[12.5px] text-bone/80" role="status">
          No encontramos “{filter.query}”. <button type="button" className="underline decoration-[color:var(--ca)] underline-offset-4" onClick={() => actions.setFilter({ category: 'TODAS', query: '' })}>Ver toda la carta</button>
        </div>
      ) : (
        <div
          ref={list}
          role="tablist"
          aria-label="Platos de la carta"
          aria-orientation="vertical"
          data-lenis-prevent
          className="no-scrollbar mt-1.5 max-h-[min(30svh,260px)] overflow-y-auto"
        >
          {view.map((d, i) => {
            const active = i === index
            return (
              <div key={d.id} className="group flex items-center">
                <button
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => actions.setActive(d.id)}
                  className={`flex h-[clamp(25px,3.9svh,31px)] min-w-0 flex-1 items-center gap-2 text-left transition-colors duration-300 ${active ? 'text-white' : 'text-bone/55 hover:text-bone'}`}
                >
                  <span className={`h-px shrink-0 self-center bg-[color:var(--ca)] transition-[width] duration-500 ${active ? 'w-3' : 'w-0'}`} aria-hidden />
                  <span className={`font-grotesk text-[9.5px] font-semibold tracking-[0.12em] ${active ? 'text-[color:var(--ca)]' : 'text-ash'}`}>{pad(i + 1)}</span>
                  <span className="truncate font-grotesk text-[10.5px] font-semibold tracking-[0.12em]">{d.name || 'NUEVO PLATO'}</span>
                  <span className="min-w-[10px] flex-1 translate-y-[4px] border-b border-dotted border-white/25" aria-hidden />
                  <span className="shrink-0 font-grotesk text-[10px] tracking-[0.04em] [font-variant-numeric:tabular-nums]">{d.price.replace('Desde ', '')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => actions.addDish(d.id)}
                  disabled={d.id === DRAFT_ID || d.portions.every((p) => p.price === null)}
                  className="ml-1.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border border-white/20 text-[12px] leading-none text-bone/70 opacity-60 transition hover:border-[color:var(--ca)] hover:bg-[color:var(--ca)] hover:text-ink group-hover:opacity-100 disabled:opacity-20"
                  aria-label={`Agregar ${d.name} a mi selección`}
                >
                  +
                </button>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

/** Selector para vertical (móvil y tablet): categorías + miniaturas en fila. */
export function MenuSelector() {
  const view = useStore((s) => s.view)
  const index = useStore(selectActiveIndex)
  const list = useRef<HTMLDivElement>(null)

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
    <div className="pe mx-auto w-full max-w-[640px]">
      <div className="mb-2">
        <CategoryTabs small />
      </div>
      <div className="flex items-center justify-center gap-2">
        <button type="button" onClick={() => actions.step(-1)} className={arrow} aria-label="Plato anterior">
          <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden><path d="M9 2L4 7l5 5" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" /></svg>
        </button>
        <div ref={list} role="tablist" aria-label="Platos de la carta" data-lenis-prevent className="no-scrollbar flex min-w-0 items-center gap-1 overflow-x-auto rounded-full border border-white/10 bg-black/50 p-1">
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
                className={`group flex shrink-0 items-center rounded-full p-[3px] transition-[background,color] duration-500 ${active ? 'bg-bone text-ink' : 'text-bone hover:bg-white/10'}`}
              >
                <span className={`transition-[transform,opacity] duration-300 ${active ? '' : 'opacity-70 group-hover:scale-105 group-hover:opacity-100'}`}>
                  <DishThumb dish={d} size={32} className="rounded-full" />
                </span>
                <span
                  className={`flex items-center gap-2 overflow-hidden whitespace-nowrap font-grotesk text-[10.5px] font-semibold tracking-[0.16em] transition-[max-width,opacity,padding] duration-500 ${active ? 'max-w-[240px] pl-2.5 pr-3.5 opacity-100' : 'max-w-0 opacity-0'}`}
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
      </div>
    </div>
  )
}
