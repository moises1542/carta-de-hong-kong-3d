import { useEffect, useMemo, useState } from 'react'
import { StageLayer, useLayerActive } from '../components/StageLayer'
import { money, resolveImage } from '../data/dishes'
import { type Offer, isVisibleToday, limaDateLabel, limaToday, msUntilLimaMidnight } from '../data/offers'
import { scrollToSection } from '../state/runtime'
import { actions, getState, useStore } from '../state/store'

/** Fecha de Lima que se actualiza sola a las 23:59 (las publicaciones vencen a esa hora). */
function useLimaDay() {
  const [day, setDay] = useState(limaToday)
  useEffect(() => {
    const t = window.setTimeout(() => setDay(limaToday()), msUntilLimaMidnight() + 1000)
    return () => window.clearTimeout(t)
  }, [day])
  return day
}

function OfferRow({ o, active }: { o: Offer; active: boolean }) {
  const show = () => o.dishId && actions.setActive(o.dishId)
  return (
    <li className={`hairline flex items-center gap-3.5 border-b py-3 transition-colors ${active ? 'bg-white/[0.035]' : ''}`}>
      <button type="button" onClick={show} className="group relative shrink-0 overflow-hidden rounded-xl ring-1 ring-white/12" aria-label={`Ver ${o.name} en 3D`}>
        {o.image ? (
          <img src={resolveImage(o.image)} alt="" className="h-[clamp(52px,8svh,68px)] w-[clamp(70px,11svh,92px)] object-cover transition-transform duration-500 group-hover:scale-110" />
        ) : (
          <span className="grid h-[60px] w-[84px] place-items-center bg-[#17130f] font-grotesk text-[9px] tracking-[0.18em] text-ash">HONG KONG</span>
        )}
      </button>
      <div className="min-w-0 flex-1">
        <p className="truncate font-grotesk text-[12.5px] font-semibold tracking-[0.1em] text-bone">{o.name.toUpperCase()}</p>
        <p className="mt-0.5 line-clamp-1 text-[12.5px] text-bone/70">{o.description}</p>
        <p className="mt-0.5 font-grotesk text-[9.5px] tracking-[0.14em] text-ash">
          {o.demo && <span className="text-[color:var(--ca)]">{o.type === 'especial' ? 'ESPECIAL DE MUESTRA' : 'PROMOCIÓN DE MUESTRA'} · </span>}
          HASTA LAS 23:59, HORA DE PERÚ
        </p>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1.5">
        <strong className="font-display text-[22px] font-medium leading-none text-white">{money(o.price)}</strong>
        <div className="flex gap-1.5">
          {o.dishId && (
            <button type="button" onClick={show} className={`rounded-full border px-2.5 py-1 font-grotesk text-[9.5px] font-semibold tracking-[0.14em] transition-colors ${active ? 'border-[color:var(--ca)] text-[color:var(--ca)]' : 'border-white/20 text-bone/80 hover:border-white/50'}`}>
              {active ? 'EN 3D' : 'VER 3D'}
            </button>
          )}
          <button type="button" onClick={() => actions.addOffer(o.id)} className="rounded-full bg-bone px-2.5 py-1 font-grotesk text-[9.5px] font-semibold tracking-[0.14em] text-ink hover:bg-white">
            AGREGAR
          </button>
        </div>
      </div>
    </li>
  )
}

/* 04 — ESPECIALES Y PROMOCIONES DEL DÍA (como data/daily.php de Hong Kong).
   El plato vinculado a cada publicación se muestra en 3D a la derecha. */
export function OffersSection() {
  const offers = useStore((s) => s.offers)
  const activeId = useStore((s) => s.activeId)
  const day = useLimaDay()
  const today = useMemo(() => offers.filter((o) => isVisibleToday(o, day)), [offers, day])
  const specials = today.filter((o) => o.type === 'especial')
  const promos = today.filter((o) => o.type === 'promocion')

  return (
    <StageLayer index={3} labelledBy="offers-title">
      <AutoShow offers={today} />
      <div className="layer-pad absolute inset-0 flex items-end wide:items-center">
        <div className="relative w-full max-w-[640px] wide:max-w-[540px]">
          <span className="scrim" aria-hidden />
          <p className="eyebrow" data-reveal>
            PUBLICADO HOY · {limaDateLabel().toUpperCase()}
          </p>
          <h2 id="offers-title" aria-label="ESPECIALES Y PROMOCIONES" className="display mt-2 text-[clamp(2rem,min(4.2vw,8.5svh),4.2rem)] text-white" data-reveal>
            <span aria-hidden>
              ESPECIALES <br className="hidden wide:block short:hidden" />
              <span className="italic text-bone/90">y promociones</span>
            </span>
          </h2>

          <div className="pe mt-4 max-h-[52svh] overflow-y-auto pr-1 no-scrollbar short:mt-3" data-lenis-prevent data-reveal>
            {(
              [
                ['ESPECIALES DEL DÍA', specials, 'Sin especial publicado hoy.'],
                ['PROMOCIONES DE HOY', promos, 'Sin promoción publicada hoy.'],
              ] as const
            ).map(([title, list, empty]) => (
              <section key={title} className="mb-3">
                <h3 className="hairline flex items-center justify-between border-b pb-1.5 font-grotesk text-[10.5px] font-semibold tracking-[0.2em] text-[color:var(--ca)]">
                  {title}
                  <span className="text-ash">{String(list.length).padStart(2, '0')}</span>
                </h3>
                {list.length === 0 ? (
                  <p className="py-3 text-[13px] text-ash">
                    {empty}{' '}
                    <button type="button" className="underline decoration-[color:var(--ca)] underline-offset-4 hover:text-bone" onClick={() => scrollToSection(1)}>
                      Mientras tanto, explora nuestra carta
                    </button>
                  </p>
                ) : (
                  <ul>
                    {list.map((o) => (
                      <OfferRow key={o.id} o={o} active={o.dishId === activeId} />
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </div>
        </div>
      </div>
    </StageLayer>
  )
}

/** Al entrar en la escena, si el plato en 3D no es de una publicación, se muestra la primera. */
function AutoShow({ offers }: { offers: Offer[] }) {
  const active = useLayerActive()
  useEffect(() => {
    if (!active || offers.length === 0) return
    const current = getState().activeId
    if (!offers.some((o) => o.dishId === current)) {
      const first = offers.find((o) => getState().dishes.some((d) => d.id === o.dishId))
      if (first) actions.setActive(first.dishId)
    }
  }, [active, offers])
  return null
}
