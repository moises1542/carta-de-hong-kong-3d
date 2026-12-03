import { useEffect, useRef, useState, type PointerEvent as RPointerEvent } from 'react'
import { CREDITOS_FOTOS } from '../data/creditos'
import { money, resolveImage } from '../data/dishes'
import { useOverlay } from '../hooks/useOverlay'
import { actions, selectActiveDish, selectCartCount, selectCartTotal, setState, useStore } from '../state/store'
import { CloseButton, OverlayShell } from './Overlay'

const creditFor = (file: string) => CREDITOS_FOTOS.find((c) => c.file === file)

/* ───────────────────────────── Foto real en detalle ───────────────────────────── */

/** Visor de la foto real: zoom 2.4× que sigue al puntero (o al dedo) y miniaturas para combos. */
export function PhotoViewer() {
  const open = useStore((s) => s.photoOpen)
  const dish = useStore(selectActiveDish)
  const close = () => setState({ photoOpen: false })
  const { mounted, rootRef, panelRef, backdropRef } = useOverlay(open, close, { from: 'fade' })
  const photos = dish.photos.length ? dish.photos : dish.image ? [dish.image] : []
  const [sel, setSel] = useState(0)
  const [zoom, setZoom] = useState(false)
  const [origin, setOrigin] = useState('50% 50%')
  const frame = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setSel(0)
    setZoom(false)
  }, [dish.id, open])

  if (!mounted) return null
  const src = photos[Math.min(sel, photos.length - 1)] ?? ''
  const credit = creditFor(src)

  const move = (e: RPointerEvent) => {
    const r = frame.current?.getBoundingClientRect()
    if (!r) return
    setOrigin(`${(((e.clientX - r.left) / r.width) * 100).toFixed(1)}% ${(((e.clientY - r.top) / r.height) * 100).toFixed(1)}%`)
  }

  return (
    <OverlayShell label={`Foto real de ${dish.name}`} rootRef={rootRef} backdropRef={backdropRef} onClose={close} className="grid place-items-center p-3 sm:p-8">
      <div ref={panelRef} className="relative z-10 flex max-h-[94svh] w-full max-w-[1100px] flex-col overflow-hidden rounded-[22px] border border-white/10 bg-[#0e0b0a] shadow-[0_40px_120px_rgba(0,0,0,0.7)]">
        <div className="flex items-start justify-between gap-4 px-5 pb-3 pt-5 sm:px-7" data-stagger>
          <div className="min-w-0">
            <p className="eyebrow">FOTO REAL · REFERENCIAL</p>
            <h2 className="display mt-1.5 truncate text-[clamp(1.5rem,3vw,2.4rem)]">{dish.name}</h2>
          </div>
          <CloseButton onClick={close} />
        </div>
        <div
          ref={frame}
          className={`relative min-h-0 flex-1 overflow-hidden bg-black ${zoom ? 'cursor-zoom-out' : 'cursor-zoom-in'}`}
          onPointerMove={move}
          onPointerDown={move}
          onClick={() => setZoom((z) => !z)}
          data-stagger
        >
          {src && (
            <img
              src={resolveImage(src)}
              alt={dish.alt || `Foto de ${dish.name}`}
              draggable={false}
              className="mx-auto block max-h-[66svh] w-full select-none object-contain transition-transform duration-300 ease-out"
              style={{ transform: zoom ? 'scale(2.4)' : 'scale(1)', transformOrigin: origin }}
            />
          )}
          <span className="pointer-events-none absolute bottom-3 left-3 rounded-full bg-black/60 px-3 py-1 font-grotesk text-[10px] tracking-[0.16em] text-bone">
            {zoom ? 'MUEVE EL CURSOR PARA RECORRER · CLIC PARA SALIR' : 'CLIC PARA ACERCAR'}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-4 px-5 py-4 sm:px-7" data-stagger>
          {photos.length > 1 && (
            <div className="flex gap-2">
              {photos.map((p, i) => (
                <button key={p} type="button" onClick={() => setSel(i)} aria-pressed={i === sel} className={`h-12 w-16 overflow-hidden rounded-lg ring-2 transition ${i === sel ? 'ring-[color:var(--ca)]' : 'ring-transparent opacity-60 hover:opacity-100'}`}>
                  <img src={resolveImage(p)} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
          <p className="min-w-0 flex-1 text-[12.5px] leading-relaxed text-ash">
            {dish.alt}
            {credit && (
              <>
                {' '}
                · Foto: {credit.author}
                {credit.license && <> · {credit.licenseUrl ? <a className="underline underline-offset-2 hover:text-bone" href={credit.licenseUrl} target="_blank" rel="noopener noreferrer">{credit.license}</a> : credit.license}</>}
              </>
            )}
          </p>
          <button type="button" className="btn-ghost" onClick={close}>
            VOLVER AL PLATO 3D
          </button>
        </div>
      </div>
    </OverlayShell>
  )
}

/* ───────────────────────────── Mi selección ───────────────────────────── */

export function CartDrawer() {
  const open = useStore((s) => s.cartOpen)
  const cart = useStore((s) => s.cart)
  const total = useStore(selectCartTotal)
  const count = useStore(selectCartCount)
  const delivery = useStore((s) => s.delivery)
  const close = () => setState({ cartOpen: false })
  const { mounted, rootRef, panelRef, backdropRef } = useOverlay(open, close, { from: 'right' })
  const [reviewed, setReviewed] = useState(false)
  useEffect(() => setReviewed(false), [open, cart.length])
  if (!mounted) return null

  return (
    <OverlayShell label="Tu selección" rootRef={rootRef} backdropRef={backdropRef} onClose={close}>
      <aside ref={panelRef} className="absolute inset-y-0 right-0 z-10 flex w-full max-w-[460px] flex-col border-l border-white/10 bg-[#0f0d0c] shadow-[-40px_0_120px_rgba(0,0,0,0.6)]">
        <header className="flex items-start justify-between gap-4 border-b border-white/10 px-5 py-5 sm:px-7" data-stagger>
          <div>
            <p className="eyebrow">MI SELECCIÓN · {count} {count === 1 ? 'PRODUCTO' : 'PRODUCTOS'}</p>
            <h2 className="display mt-1.5 text-[clamp(1.6rem,3.4vw,2rem)]">TU SELECCIÓN</h2>
          </div>
          <CloseButton onClick={close} />
        </header>
        <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-5 sm:px-7" data-lenis-prevent data-stagger>
          <p className="rounded-xl border border-amber-300/25 bg-amber-200/[0.07] px-4 py-3 text-[12.5px] text-amber-100/90">
            Demostración: esta selección no se envía al restaurante ni genera cobros.
          </p>
          <button type="button" onClick={() => setState({ deliveryOpen: true })} className="mt-4 flex w-full items-center justify-between rounded-xl border border-white/10 px-4 py-3 text-left transition-colors hover:border-white/30">
            <span className="font-grotesk text-[11px] tracking-[0.14em] text-ash">PREFERENCIA</span>
            <span className="font-grotesk text-[12px] font-semibold tracking-[0.12em] text-bone">
              {delivery === 'delivery' ? 'DELIVERY' : delivery === 'pickup' ? 'RECOJO EN LOCAL' : 'ELIGE CÓMO PEDIR'} · <span className="text-[color:var(--ca)]">CAMBIAR</span>
            </span>
          </button>

          {cart.length === 0 ? (
            <div className="py-14 text-center">
              <p className="font-grotesk text-[13px] tracking-[0.14em] text-bone">AÚN NO HAS ELEGIDO NADA</p>
              <p className="mt-2 text-[13px] text-ash">Explora la carta en 3D y pulsa AGREGAR.</p>
            </div>
          ) : (
            <ul className="hairline mt-5 border-t">
              {cart.map((l) => (
                <li key={l.key} className="hairline flex items-center gap-3 border-b py-3.5">
                  <span className="h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-[#17130f] ring-1 ring-white/10">
                    {l.image && <img src={resolveImage(l.image)} alt="" className="h-full w-full object-cover" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-grotesk text-[12.5px] font-semibold tracking-[0.08em] text-bone">{l.name}</p>
                    <p className="font-grotesk text-[11px] tracking-[0.08em] text-ash">
                      {l.portion && `${l.portion} · `}
                      {money(l.price)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5" role="group" aria-label={`Cantidad de ${l.name}`}>
                    <button type="button" className="grid h-7 w-7 place-items-center rounded-full border border-white/15 text-bone hover:border-white/50" onClick={() => actions.setQty(l.key, l.qty - 1)} aria-label="Quitar uno">
                      −
                    </button>
                    <span className="w-6 text-center font-grotesk text-[12px] text-bone" aria-live="polite">{l.qty}</span>
                    <button type="button" className="grid h-7 w-7 place-items-center rounded-full border border-white/15 text-bone hover:border-white/50" onClick={() => actions.setQty(l.key, l.qty + 1)} aria-label="Agregar uno">
                      +
                    </button>
                  </div>
                  <span className="w-[74px] text-right font-grotesk text-[12px] text-bone">{money(l.price * l.qty)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <footer className="border-t border-white/10 px-5 py-5 sm:px-7" data-stagger>
          <div className="flex items-baseline justify-between">
            <span className="font-grotesk text-[11px] tracking-[0.18em] text-ash">SUBTOTAL</span>
            <strong className="font-display text-[30px] font-medium text-white">{money(total)}</strong>
          </div>
          <p className="mt-1 text-[12px] text-ash">Disponibilidad y entrega pendientes de confirmación con el restaurante.</p>
          {reviewed && (
            <p className="mt-3 rounded-xl bg-emerald-400/10 px-4 py-3 text-[12.5px] text-emerald-100" role="status">
              Selección revisada: {count} producto(s) por {money(total)}. En esta demostración el pedido no se envía.
            </p>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" className="btn-solid flex-1" disabled={!cart.length} onClick={() => (delivery ? setReviewed(true) : setState({ deliveryOpen: true }))}>
              REVISAR SELECCIÓN DE MUESTRA
            </button>
            {cart.length > 0 && (
              <button type="button" className="btn-ghost" onClick={actions.clearCart}>
                VACIAR
              </button>
            )}
          </div>
        </footer>
      </aside>
    </OverlayShell>
  )
}

/* ───────────────────────────── ¿Cómo lo disfrutamos? ───────────────────────────── */

export function DeliveryDialog() {
  const open = useStore((s) => s.deliveryOpen)
  const current = useStore((s) => s.delivery)
  const close = () => setState({ deliveryOpen: false })
  const { mounted, rootRef, panelRef, backdropRef } = useOverlay(open, close, { from: 'bottom' })
  const [choice, setChoice] = useState(current ?? 'delivery')
  useEffect(() => {
    if (open) setChoice(current ?? 'delivery')
  }, [open, current])
  if (!mounted) return null
  const opts = [
    { id: 'delivery' as const, title: 'Delivery', note: 'Tu antojo, donde estés' },
    { id: 'pickup' as const, title: 'Recojo en local', note: 'Listo para llevar' },
  ]
  return (
    <OverlayShell label="Cómo pedir" rootRef={rootRef} backdropRef={backdropRef} onClose={close} className="z-[60] grid place-items-center p-3">
      <form
        ref={panelRef as unknown as React.RefObject<HTMLFormElement>}
        onSubmit={(e) => {
          e.preventDefault()
          actions.setDelivery(choice)
        }}
        className="relative z-10 w-full max-w-[440px] rounded-[20px] border border-white/10 bg-[#100d0c] p-6 shadow-[0_40px_120px_rgba(0,0,0,0.7)]"
      >
        <div className="flex items-start justify-between gap-4" data-stagger>
          <h2 className="display text-[clamp(1.6rem,4vw,2.2rem)]">¿CÓMO LO DISFRUTAMOS?</h2>
          <CloseButton onClick={close} />
        </div>
        <p className="mt-2 text-[13px] text-ash" data-stagger>
          Elige tu preferencia para armar tu pedido de muestra.
        </p>
        <div className="mt-4 grid gap-2" role="radiogroup" data-stagger>
          {opts.map((o) => (
            <label key={o.id} className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 transition-colors ${choice === o.id ? 'border-[color:var(--ca)] bg-white/[0.04]' : 'border-white/10 hover:border-white/30'}`}>
              <input type="radio" name="delivery" value={o.id} checked={choice === o.id} onChange={() => setChoice(o.id)} className="accent-[color:var(--ca)]" />
              <span>
                <span className="block font-grotesk text-[12.5px] font-semibold tracking-[0.12em] text-bone">{o.title.toUpperCase()}</span>
                <span className="block text-[12px] text-ash">{o.note}</span>
              </span>
            </label>
          ))}
        </div>
        <p className="mt-3 text-[12px] text-ash" data-stagger>
          La cobertura, dirección y horarios están por confirmar.
        </p>
        <button type="submit" className="btn-solid mt-4 w-full" data-stagger>
          GUARDAR PREFERENCIA
        </button>
      </form>
    </OverlayShell>
  )
}

/* ───────────────────────────── Créditos de imágenes ───────────────────────────── */

export function CreditsDialog() {
  const open = useStore((s) => s.creditsOpen)
  const close = () => setState({ creditsOpen: false })
  const { mounted, rootRef, panelRef, backdropRef } = useOverlay(open, close, { from: 'bottom' })
  if (!mounted) return null
  return (
    <OverlayShell label="Créditos de imágenes" rootRef={rootRef} backdropRef={backdropRef} onClose={close} className="grid place-items-center p-3 sm:p-6">
      <div ref={panelRef} className="relative z-10 flex max-h-[90svh] w-full max-w-[760px] flex-col rounded-[20px] border border-white/10 bg-[#100d0c] shadow-[0_40px_120px_rgba(0,0,0,0.7)]">
        <div className="flex items-start justify-between gap-4 p-6 pb-3" data-stagger>
          <div>
            <p className="eyebrow">INFORMACIÓN DEL SITIO</p>
            <h2 className="display mt-1.5 text-[clamp(1.6rem,4vw,2.2rem)]">CRÉDITOS DE IMÁGENES</h2>
            <p className="mt-1 text-[12.5px] text-ash">Fotografías referenciales de la carta, convertidas a WebP. Los modelos 3D se generan por código.</p>
          </div>
          <CloseButton onClick={close} />
        </div>
        <ul className="flex-1 space-y-1.5 overflow-y-auto px-6 pb-6 text-[12.5px] leading-relaxed text-bone/80" data-lenis-prevent data-stagger>
          {CREDITOS_FOTOS.map((c) => (
            <li key={c.file}>
              <span className="text-bone">{c.dish}</span> —{' '}
              {c.source ? (
                <a href={c.source} target="_blank" rel="noopener noreferrer" className="underline decoration-white/25 underline-offset-2 hover:text-white">
                  {c.title}
                </a>
              ) : (
                c.title
              )}
              {c.author && <> · {c.author}</>}
              {c.license && (
                <>
                  {' '}
                  ·{' '}
                  {c.licenseUrl ? (
                    <a href={c.licenseUrl} target="_blank" rel="noopener noreferrer" className="underline decoration-white/25 underline-offset-2 hover:text-white">
                      {c.license}
                    </a>
                  ) : (
                    c.license
                  )}
                </>
              )}
            </li>
          ))}
        </ul>
      </div>
    </OverlayShell>
  )
}

/** Barra flotante "Mi selección" (equivale al quick-order de Hong Kong). */
export function QuickOrder() {
  const count = useStore(selectCartCount)
  const total = useStore(selectCartTotal)
  const anyOpen = useStore((s) => s.cartOpen || s.manageOpen || s.menuOpen || s.reservationOpen || s.photoOpen)
  if (!count || anyOpen) return null
  return (
    <button
      type="button"
      onClick={actions.openCart}
      className="fixed bottom-4 left-1/2 z-30 flex -translate-x-1/2 items-center gap-3 rounded-full border border-white/15 bg-bone px-5 py-2.5 font-grotesk text-[11px] font-semibold tracking-[0.16em] text-ink shadow-[0_20px_60px_rgba(0,0,0,0.5)] transition-transform hover:scale-[1.03] wide:hidden"
    >
      MI SELECCIÓN <span className="rounded-full bg-ink px-2 py-0.5 text-bone">{count}</span> {money(total)}
    </button>
  )
}
