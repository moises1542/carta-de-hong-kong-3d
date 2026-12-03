import { useMemo, useState } from 'react'
import { money, parsePrice, resolveImage, slugify } from '../data/dishes'
import { type Offer, limaToday } from '../data/offers'
import { scrollToSection } from '../state/runtime'
import { actions, setState, toast, useStore } from '../state/store'

/* ──────────────────────────────────────────────────────────────────────────
 *  GESTIONAR › ESPECIALES Y PROMOCIONES
 *  Como el panel de Hong Kong: nombre, descripción, fecha, precio y una
 *  composición con las fotos de hasta cuatro platos o bebidas de la carta.
 * ────────────────────────────────────────────────────────────────────────── */

type Form = { id: string; type: Offer['type']; name: string; description: string; price: string; date: string; picks: string[]; demo: boolean }

const blank = (): Form => ({ id: '', type: 'promocion', name: '', description: '', price: '', date: limaToday(), picks: [], demo: false })

/** Compone las fotos elegidas lado a lado (como la "composición" del panel PHP). */
async function compose(srcs: string[]): Promise<string> {
  const W = 900
  const H = 600
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#120e0c'
  ctx.fillRect(0, 0, W, H)
  const imgs = await Promise.all(
    srcs.map(
      (s) =>
        new Promise<HTMLImageElement | null>((res) => {
          const im = new Image()
          im.onload = () => res(im)
          im.onerror = () => res(null)
          im.src = resolveImage(s)
        }),
    ),
  )
  const ok = imgs.filter((i): i is HTMLImageElement => !!i)
  const w = W / Math.max(1, ok.length)
  ok.forEach((im, i) => {
    const ia = im.width / im.height
    const ca = w / H
    let sw = im.width
    let sh = im.height
    if (ia > ca) sw = im.height * ca
    else sh = im.width / ca
    ctx.drawImage(im, (im.width - sw) / 2, (im.height - sh) / 2, sw, sh, i * w + (i ? 3 : 0), 0, w - (i ? 3 : 0), H)
  })
  return c.toDataURL('image/jpeg', 0.82)
}

export function OffersTab() {
  const offers = useStore((s) => s.offers)
  const dishes = useStore((s) => s.dishes)
  const [form, setForm] = useState<Form | null>(null)
  const [query, setQuery] = useState('')
  const [busy, setBusy] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const today = limaToday()

  const found = useMemo(() => {
    const q = query.trim().toLowerCase()
    return q ? dishes.filter((d) => d.name.toLowerCase().includes(q)).slice(0, 8) : []
  }, [query, dishes])

  const edit = (o: Offer) =>
    setForm({ id: o.id, type: o.type, name: o.name, description: o.description, price: (o.price / 100).toFixed(2), date: o.date, picks: o.dishId ? [o.dishId] : [], demo: o.demo })

  const save = async () => {
    if (!form) return
    const e: Record<string, string> = {}
    if (form.name.trim().length < 3) e.name = 'Escribe un nombre de al menos 3 caracteres.'
    const price = parsePrice(form.price)
    if (price === null || price <= 0) e.price = 'Indica un precio válido.'
    if (form.date && form.date < today) e.date = 'La fecha ya pasó (las publicaciones vencen a las 23:59 de Perú).'
    if (form.picks.length === 0) e.picks = 'Elige al menos un plato o bebida para la foto y el 3D.'
    setErrors(e)
    if (Object.keys(e).length) return
    setBusy(true)
    try {
      const pics = form.picks.map((id) => dishes.find((d) => d.id === id)?.image).filter((s): s is string => !!s)
      const prev = offers.find((o) => o.id === form.id)
      const samePicks = prev && prev.dishId === form.picks[0] && form.picks.length === 1
      const image = samePicks ? prev.image : pics.length > 1 ? await compose(pics) : pics[0] ?? ''
      actions.saveOffer({
        id: form.id || `${form.type}-${slugify(form.name)}-${Date.now().toString(36)}`,
        type: form.type,
        name: form.name.trim(),
        description: form.description.trim(),
        price: price!,
        date: form.date,
        dishId: form.picks[0],
        image,
        demo: form.demo && !!samePicks,
      })
      setForm(null)
    } catch {
      toast('No se pudo crear la composición de fotos.')
    } finally {
      setBusy(false)
    }
  }

  if (form) {
    const set = (p: Partial<Form>) => setForm({ ...form, ...p })
    return (
      <form
        className="space-y-4"
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          save()
        }}
      >
        <div className="seg" role="group" aria-label="Tipo de publicación">
          {(['especial', 'promocion'] as const).map((t) => (
            <button key={t} type="button" aria-pressed={form.type === t} onClick={() => set({ type: t })}>
              {t === 'especial' ? 'ESPECIAL DEL DÍA' : 'PROMOCIÓN'}
            </button>
          ))}
        </div>
        <div>
          <label className="field-label" htmlFor="o-name">NOMBRE</label>
          <input id="o-name" className="field" value={form.name} maxLength={70} onChange={(e) => set({ name: e.target.value })} placeholder="ej. Lomo saltado con chicha morada" />
          {errors.name && <p className="field-error">{errors.name}</p>}
        </div>
        <div>
          <label className="field-label" htmlFor="o-desc">DESCRIPCIÓN</label>
          <textarea id="o-desc" rows={2} className="field resize-none" value={form.description} maxLength={160} onChange={(e) => set({ description: e.target.value })} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="field-label" htmlFor="o-date">FECHA (HORA DE PERÚ)</label>
            <input id="o-date" type="date" className="field" min={today} value={form.date} onChange={(e) => set({ date: e.target.value })} />
            {errors.date ? <p className="field-error">{errors.date}</p> : <p className="mt-1 text-[11.5px] text-ash/80">Vence a las 23:59 de ese día. Vacía = muestra diaria.</p>}
          </div>
          <div>
            <label className="field-label" htmlFor="o-price">PRECIO (S/)</label>
            <input id="o-price" className="field" inputMode="decimal" value={form.price} onChange={(e) => set({ price: e.target.value })} placeholder="32.00" />
            {errors.price && <p className="field-error">{errors.price}</p>}
          </div>
        </div>
        <div>
          <span className="field-label">COMPOSICIÓN · HASTA 4 FOTOS (LA PRIMERA SE MUESTRA EN 3D)</span>
          <div className="flex flex-wrap gap-2">
            {form.picks.map((id, i) => {
              const d = dishes.find((x) => x.id === id)
              return (
                <span key={`${id}-${i}`} className="chip normal-case tracking-[0.04em]">
                  {i === 0 && <span className="text-[color:var(--ca)]">3D ·</span>} {d?.name ?? id}
                  <button type="button" aria-label="Quitar" className="ml-1 text-ash hover:text-white" onClick={() => set({ picks: form.picks.filter((_, j) => j !== i) })}>
                    ×
                  </button>
                </span>
              )
            })}
          </div>
          <input className="field mt-2" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Busca un plato o bebida para añadir su foto" aria-label="Buscar plato para la composición" />
          {found.length > 0 && (
            <ul className="mt-1 rounded-xl border border-white/10">
              {found.map((d) => (
                <li key={d.id}>
                  <button
                    type="button"
                    disabled={form.picks.length >= 4}
                    onClick={() => {
                      set({ picks: [...form.picks, d.id] })
                      setQuery('')
                    }}
                    className="flex w-full items-center gap-3 px-3 py-2 text-left text-[12.5px] hover:bg-white/5 disabled:opacity-40"
                  >
                    {d.image && <img src={resolveImage(d.image)} alt="" className="h-8 w-10 rounded object-cover" />}
                    {d.name} <span className="ml-auto text-ash">{d.price}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {errors.picks && <p className="field-error">{errors.picks}</p>}
        </div>
        <div className="flex flex-wrap gap-2 border-t border-white/10 pt-4">
          <button type="submit" className="btn-accent" disabled={busy}>
            {busy ? 'COMPONIENDO…' : form.id ? 'GUARDAR CAMBIOS' : 'PROGRAMAR PUBLICACIÓN'}
          </button>
          <button type="button" className="btn-ghost" onClick={() => setForm(null)}>
            CANCELAR
          </button>
        </div>
      </form>
    )
  }

  const sorted = [...offers].sort((a, b) => (a.date || '0').localeCompare(b.date || '0'))
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13px] text-ash">Las publicaciones aparecen en su fecha y vencen a las 23:59, hora de Perú.</p>
        <button type="button" className="btn-accent" onClick={() => setForm(blank())}>
          + NUEVA PUBLICACIÓN
        </button>
      </div>
      <ul className="hairline border-t">
        {sorted.length === 0 && <li className="py-10 text-center text-[13px] text-ash">No hay publicaciones.</li>}
        {sorted.map((o) => {
          const state = o.date === '' ? 'MUESTRA DIARIA' : o.date === today ? 'HOY' : o.date > today ? 'PROGRAMADA' : 'VENCIDA'
          return (
            <li key={o.id} className="hairline flex items-center gap-3 border-b py-3">
              {o.image ? <img src={resolveImage(o.image)} alt="" className="h-12 w-16 shrink-0 rounded-lg object-cover" /> : <span className="h-12 w-16 shrink-0 rounded-lg bg-white/5" />}
              <div className="min-w-0 flex-1">
                <p className="truncate font-grotesk text-[12.5px] font-semibold tracking-[0.08em] text-bone">{o.name}</p>
                <p className="font-grotesk text-[10.5px] tracking-[0.12em] text-ash">
                  {o.type === 'especial' ? 'ESPECIAL' : 'PROMOCIÓN'} · {money(o.price)} · <span className={state === 'VENCIDA' ? 'text-red-300' : 'text-[color:var(--ca)]'}>{state}</span>
                  {o.date && ` · ${o.date}`}
                </p>
              </div>
              <button type="button" className="font-grotesk text-[10.5px] font-semibold tracking-[0.16em] text-bone/85 hover:text-white" onClick={() => edit(o)}>
                EDITAR
              </button>
              <button type="button" className="font-grotesk text-[10.5px] font-semibold tracking-[0.16em] text-red-300/80 hover:text-red-200" onClick={() => actions.removeOffer(o.id)}>
                QUITAR
              </button>
            </li>
          )
        })}
      </ul>
      <div className="flex gap-2">
        <button
          type="button"
          className="btn-ghost"
          onClick={() => {
            actions.resetOffers()
            toast('Publicaciones de muestra restauradas.')
          }}
        >
          RESTAURAR MUESTRAS
        </button>
        <button type="button" className="btn-ghost" onClick={() => {
            setState({ manageOpen: false })
            window.setTimeout(() => scrollToSection(3, true), 150)
          }}>
          VER EN LA PÁGINA
        </button>
      </div>
    </div>
  )
}
