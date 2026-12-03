import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  BADGES,
  CATEGORIES,
  CATEGORY_LABELS,
  COMBO_PARTS,
  PROTEINS,
  PROTEIN_LABELS,
  SIDES,
  SIDE_LABELS,
  money,
  parsePrice,
  DEFAULT_FORM_BY_CATEGORY,
  FORMS,
  FORM_LABELS,
  HEX_RE,
  DEFAULT_DISHES,
  resolveImage,
  menuToJson,
  parseMenuJson,
  validateDish,
  type Category,
  type Dish,
  type DishErrors,
} from '../data/dishes'
import { SECTIONS, pad } from '../data/copy'
import { useOverlay } from '../hooks/useOverlay'
import { scrollToSection } from '../state/runtime'
import { actions, setState, toast, useStore, type ManageTab } from '../state/store'
import { CloseButton, OverlayShell } from './Overlay'
import { OffersTab } from './OffersTab'
import { DishThumb } from './DishThumb'

/* ──────────────────────────────────────────────────────────────────────────
 *  GESTIONAR — carta, precios, ofertas del día y escena 3D
 *  Pestañas: CARTA · AGREGAR / EDITAR · OFERTAS · ESCENA Y DATOS
 * ────────────────────────────────────────────────────────────────────────── */

const TABS: { id: ManageTab; label: string }[] = [
  { id: 'CARTA', label: 'CARTA' },
  { id: 'EDITAR', label: 'AGREGAR / EDITAR' },
  { id: 'OFERTAS', label: 'OFERTAS DEL DÍA' },
  { id: 'ESCENA', label: 'ESCENA 3D Y DATOS' },
]

export function MenuManagerPanel() {
  const open = useStore((s) => s.manageOpen)
  const tab = useStore((s) => s.manageTab)
  const close = () => actions.closeAll()
  const { mounted, rootRef, panelRef, backdropRef } = useOverlay(open, close, { from: 'right' })
  if (!mounted) return null

  return (
    <OverlayShell label="Gestor de carta y escena" rootRef={rootRef} backdropRef={backdropRef} onClose={close}>
      <aside
        ref={panelRef}
        className="absolute inset-y-0 right-0 z-10 flex w-full max-w-[580px] flex-col border-l border-white/10 bg-[#0f0d0c] shadow-[-40px_0_120px_rgba(0,0,0,0.6)]"
      >
        <header className="border-b border-white/10 px-5 pb-0 pt-5 sm:px-7">
          <div className="flex items-start justify-between gap-4" data-stagger>
            <div>
              <p className="eyebrow">ACCESO INTERNO · DEMOSTRACIÓN</p>
              <h2 className="display mt-1.5 text-[clamp(1.35rem,3.4vw,1.75rem)] sm:whitespace-nowrap">GESTIONAR CARTA Y OFERTAS</h2>
            </div>
            <CloseButton onClick={close} />
          </div>
          <div className="-mb-px mt-5 flex gap-1 overflow-x-auto" role="tablist" data-stagger>
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => setState({ manageTab: t.id })}
                className={`whitespace-nowrap border-b-2 px-3 pb-3 pt-1 font-grotesk text-[11px] font-semibold tracking-[0.18em] transition-colors ${
                  tab === t.id ? 'border-[color:var(--ca)] text-bone' : 'border-transparent text-ash hover:text-bone'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </header>
        <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-6 sm:px-7" data-lenis-prevent data-stagger>
          {tab === 'CARTA' && <DishesTab />}
          {tab === 'EDITAR' && <EditTab />}
          {tab === 'OFERTAS' && <OffersTab />}
          {tab === 'ESCENA' && <SceneTab />}
        </div>
      </aside>
    </OverlayShell>
  )
}

/* ───────────────────────────── Pestaña CARTA ───────────────────────────── */

function Swatch({ d, size = 40 }: { d: Pick<Dish, 'primary' | 'secondary' | 'image' | 'name'>; size?: number }) {
  return <DishThumb dish={d} size={size} />
}

/** Redimensiona la foto subida (máx. 1100 px) para que la carta quepa en localStorage. */
function compressImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) return reject(new Error('El archivo no es una imagen.'))
    if (file.size > 15_000_000) return reject(new Error('La imagen supera 15 MB.'))
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      const max = 1100
      const k = Math.min(1, max / Math.max(img.width, img.height))
      const c = document.createElement('canvas')
      c.width = Math.round(img.width * k)
      c.height = Math.round(img.height * k)
      const ctx = c.getContext('2d')!
      ctx.drawImage(img, 0, 0, c.width, c.height)
      URL.revokeObjectURL(url)
      // conserva la transparencia de los PNG recortados; el resto pasa a JPEG
      const keepAlpha = file.type === 'image/png' || file.type === 'image/webp'
      let out = keepAlpha ? c.toDataURL('image/webp', 0.86) : c.toDataURL('image/jpeg', 0.84)
      if (!out.startsWith('data:image/webp') && keepAlpha) out = c.toDataURL('image/png')
      resolve(out)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('No se pudo leer la imagen.'))
    }
    img.src = url
  })
}

function PhotoField({ draft, error }: { draft: Dish; error?: string }) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)
  const isUrl = /^https?:/i.test(draft.image)
  const [url, setUrl] = useState(isUrl ? draft.image : '')

  const onFile = async (f: File) => {
    setBusy(true)
    setMsg(null)
    try {
      const data = await compressImage(f)
      actions.updateDraft({ image: data })
      setUrl('')
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'No se pudo cargar la imagen.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <span className="field-label">FOTO REAL DEL PLATO</span>
      <div className="flex gap-4 rounded-2xl border border-white/10 bg-white/[0.02] p-3">
        <div className="relative aspect-[16/10] w-36 shrink-0 overflow-hidden rounded-xl bg-[radial-gradient(circle_at_50%_45%,#2b1f19,#0d0a09)] ring-1 ring-white/10">
          {draft.image ? (
            <img
              src={resolveImage(draft.image)}
              alt="Vista previa de la foto"
              className={`h-full w-full ${/\.png$|^data:image\/(png|webp)/i.test(draft.image) ? 'object-contain p-1.5' : 'object-cover'}`}
            />
          ) : (
            <span className="absolute inset-0 grid place-items-center font-grotesk text-[10px] tracking-[0.18em] text-ash">SIN FOTO</span>
          )}
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-ghost !px-3 !py-1.5" onClick={() => fileRef.current?.click()} disabled={busy}>
              {busy ? 'PROCESANDO…' : draft.image ? 'CAMBIAR FOTO' : 'SUBIR FOTO'}
            </button>
            {draft.image && (
              <button
                type="button"
                className="btn-danger !px-3 !py-1.5"
                onClick={() => {
                  actions.updateDraft({ image: '', form: draft.form === 'foto' ? DEFAULT_FORM_BY_CATEGORY[draft.category] : draft.form })
                  setUrl('')
                }}
              >
                QUITAR
              </button>
            )}
          </div>
          <input
            className="field !py-2 text-[13px]"
            placeholder="o pega una URL: https://…"
            value={url}
            onChange={(e) => {
              setUrl(e.target.value)
              const v = e.target.value.trim()
              if (/^https?:\/\/\S+$/i.test(v)) actions.updateDraft({ image: v })
            }}
            aria-label="URL de la foto"
          />
          <p className="text-[11.5px] text-ash/80">JPG, PNG o WebP. Se muestra al costado del plato 3D, en la ficha y en las miniaturas.</p>
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) onFile(f)
            e.target.value = ''
          }}
        />
      </div>
      {(error || msg) && <p className="field-error">{msg ?? error}</p>}
    </div>
  )
}

function IconBtn({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={label}
      aria-label={label}
      className="grid h-8 w-8 place-items-center rounded-lg border border-white/10 text-bone/80 transition-colors hover:border-white/30 hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
    >
      {children}
    </button>
  )
}

function DishesTab() {
  const dishes = useStore((s) => s.dishes)
  const activeId = useStore((s) => s.activeId)
  const [query, setQuery] = useState('')
  const [cat, setCat] = useState<Category | 'TODAS'>('TODAS')
  const [confirmId, setConfirmId] = useState<string | null>(null)
  const onlyOne = dishes.length <= 1

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return dishes.filter(
      (d) =>
        (cat === 'TODAS' || d.category === cat) &&
        (!q || `${d.name} ${d.group} ${d.subtitle} ${d.ingredients.join(' ')}`.toLowerCase().includes(q)),
    )
  }, [dishes, query, cat])

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row">
        <input
          className="field flex-1"
          placeholder="Buscar plato, nota o ingrediente…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Buscar plato"
        />
        <button type="button" className="btn-accent" onClick={actions.startNew}>
          + AGREGAR PLATO
        </button>
      </div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por categoría">
        {(['TODAS', ...CATEGORIES] as const).map((c) => (
          <button
            key={c}
            type="button"
            aria-pressed={cat === c}
            onClick={() => setCat(c)}
            className={`chip transition-colors ${cat === c ? '!border-[color:var(--ca)] !bg-[color:var(--ca)] !text-ink' : 'hover:border-white/30'}`}
          >
            {c === 'TODAS' ? 'TODAS' : CATEGORY_LABELS[c].toUpperCase()}
            <span className="opacity-60">{c === 'TODAS' ? dishes.length : dishes.filter((d) => d.category === c).length}</span>
          </button>
        ))}
      </div>

      {onlyOne && (
        <p className="rounded-xl border border-amber-300/30 bg-amber-200/10 px-4 py-3 text-[13px] text-amber-100">
          La carta tiene un solo plato. Agrega otro antes de poder eliminarlo.
        </p>
      )}

      <ul className="hairline border-t">
        {filtered.length === 0 && (
          <li className="px-4 py-10 text-center text-[13px] text-ash">No hay platos que coincidan con el filtro.</li>
        )}
        {filtered.map((d) => {
          const idx = dishes.findIndex((x) => x.id === d.id)
          const isActive = d.id === activeId
          const link = 'font-grotesk text-[10.5px] font-semibold tracking-[0.18em] transition-colors disabled:cursor-not-allowed disabled:opacity-30 coarse:py-2'
          return (
            <li key={d.id} className="hairline relative border-b py-3.5 pl-3">
              {/* marca del plato que está en escena */}
              <span
                className={`absolute left-0 top-3.5 h-[44px] w-px transition-colors ${isActive ? 'bg-[color:var(--ca)]' : 'bg-transparent'}`}
                aria-hidden
              />
              <div className="flex items-center gap-3">
                <button type="button" onClick={() => actions.setActive(d.id)} aria-label={`Mostrar ${d.name} en escena`} className="shrink-0">
                  <DishThumb dish={d} size={44} className="rounded-full" />
                </button>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline gap-2">
                    <span className="font-grotesk text-[10.5px] text-ash">{pad(idx + 1)}</span>
                    <h3 className="truncate font-grotesk text-[13.5px] font-semibold tracking-[0.08em] text-bone">{d.name}</h3>
                  </div>
                  <p className="mt-0.5 truncate font-grotesk text-[10.5px] tracking-[0.12em] text-bone/65">
                    {d.group} · {d.price}
                    {d.badge !== 'NINGUNO' && <span className="text-ash"> · {d.badge}</span>}
                    {isActive && <span className="text-[color:var(--ca)]"> · EN ESCENA</span>}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <IconBtn label="Subir posición" disabled={idx === 0} onClick={() => actions.move(d.id, -1)}>
                    <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden><path d="M6 10V2M2.5 5.5L6 2l3.5 3.5" stroke="currentColor" strokeWidth="1.4" fill="none" strokeLinecap="round" /></svg>
                  </IconBtn>
                  <IconBtn label="Bajar posición" disabled={idx === dishes.length - 1} onClick={() => actions.move(d.id, 1)}>
                    <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden><path d="M6 2v8M2.5 6.5L6 10l3.5-3.5" stroke="currentColor" strokeWidth="1.4" fill="none" strokeLinecap="round" /></svg>
                  </IconBtn>
                </div>
              </div>

              {confirmId === d.id ? (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-400/30 bg-red-500/10 px-3 py-2.5">
                  <span className="text-[12.5px] text-red-100">¿Eliminar {d.name} de la carta?</span>
                  <div className="flex gap-2">
                    <button type="button" className="btn-ghost !px-3 !py-1.5" onClick={() => setConfirmId(null)}>
                      CANCELAR
                    </button>
                    <button
                      type="button"
                      className="btn-danger !px-3 !py-1.5"
                      onClick={() => {
                        actions.remove(d.id)
                        setConfirmId(null)
                      }}
                    >
                      CONFIRMAR
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mt-2 flex items-center gap-5 pl-[56px]">
                  <button type="button" className={`${link} text-bone/85 hover:text-white`} onClick={() => actions.startEdit(d.id)}>
                    EDITAR
                  </button>
                  <button type="button" className={`${link} text-bone/85 hover:text-white`} onClick={() => actions.duplicate(d.id)}>
                    DUPLICAR
                  </button>
                  <button
                    type="button"
                    className={`${link} ml-auto text-red-300/80 hover:text-red-200`}
                    disabled={onlyOne}
                    title={onlyOne ? 'Debe quedar al menos un plato en la carta' : undefined}
                    onClick={() => setConfirmId(d.id)}
                  >
                    ELIMINAR
                  </button>
                </div>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}

/* ───────────────────────────── Pestaña AGREGAR / EDITAR ───────────────────────────── */

function Field({ label, id, error, children, hint }: { label: string; id: string; error?: string; hint?: string; children: ReactNode }) {
  return (
    <div>
      <label className="field-label" htmlFor={id}>
        {label}
      </label>
      {children}
      {error ? <p className="field-error">{error}</p> : hint ? <p className="mt-1 text-[11.5px] text-ash/80">{hint}</p> : null}
    </div>
  )
}

function ColorField({ label, id, value, error, onChange }: { label: string; id: string; value: string; error?: string; onChange: (v: string) => void }) {
  const [text, setText] = useState(value)
  useEffect(() => setText(value), [value])
  return (
    <Field label={label} id={id} error={error}>
      <div className="flex items-center gap-2">
        <input
          type="color"
          value={HEX_RE.test(value) ? value : '#000000'}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          className="h-[42px] w-12 shrink-0"
          aria-label={`${label} (selector)`}
        />
        <input
          id={id}
          className="field font-grotesk uppercase tracking-[0.1em]"
          value={text}
          maxLength={7}
          aria-invalid={!!error}
          onChange={(e) => {
            let v = e.target.value.trim()
            if (v && !v.startsWith('#')) v = `#${v}`
            setText(v)
            onChange(v.toUpperCase())
          }}
        />
      </div>
    </Field>
  )
}

function EditTab() {
  const draft = useStore((s) => s.draft)
  const isNew = useStore((s) => s.draftIsNew)
  const dishes = useStore((s) => s.dishes)
  const [submitted, setSubmitted] = useState(false)
  const [ingText, setIngText] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const draftKey = draft ? (isNew ? '__new__' : draft.id) : null

  useEffect(() => {
    setSubmitted(false)
    setConfirmDelete(false)
    setIngText(draft ? draft.ingredients.join(', ') : '')
    // solo al cambiar de borrador
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draftKey])

  if (!draft) {
    return (
      <div className="space-y-6">
        <div className="rounded-2xl border border-dashed border-white/15 p-6 text-center">
          <p className="font-grotesk text-[13px] tracking-[0.12em] text-bone">CREA UN NUEVO PLATO O BEBIDA</p>
          <p className="mx-auto mt-2 max-w-sm text-[13px] text-ash">
            Verás la vista previa en la escena 3D mientras completas el formulario.
          </p>
          <button type="button" className="btn-accent mt-5" onClick={actions.startNew}>
            + AGREGAR PLATO
          </button>
        </div>
        <div>
          <p className="field-label">O ELIGE UN PLATO PARA EDITAR</p>
          <ul className="mt-2 grid gap-2 sm:grid-cols-2">
            {dishes.map((d) => (
              <li key={d.id}>
                <button
                  type="button"
                  onClick={() => actions.startEdit(d.id)}
                  className="flex w-full items-center gap-3 rounded-xl border border-white/10 p-2.5 text-left transition-colors hover:border-white/30"
                >
                  <Swatch d={d} size={30} />
                  <span className="truncate font-grotesk text-[12px] font-semibold tracking-[0.08em]">{d.name}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    )
  }

  const allErrors: DishErrors = validateDish(draft)
  const errors: DishErrors = submitted ? allErrors : {}
  const set = (patch: Partial<Dish>) => actions.updateDraft(patch)

  const save = () => {
    setSubmitted(true)
    if (Object.keys(allErrors).length) {
      toast('Revisa los campos marcados antes de guardar.')
      return
    }
    actions.commitDraft()
    setState({ manageTab: 'CARTA' })
  }

  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault()
        save()
      }}
      noValidate
    >
      {/* vista previa en vivo */}
      <div
        className="relative overflow-hidden rounded-2xl border border-white/10 p-4"
        style={{ background: `linear-gradient(120deg, ${draft.primary}33, ${draft.secondary}22 55%, transparent)` }}
      >
        <div className="flex items-center gap-4">
          <Swatch d={draft} size={52} />
          <div className="min-w-0">
            <p className="eyebrow">{isNew ? 'NUEVO PLATO · VISTA PREVIA EN VIVO' : 'EDITANDO · VISTA PREVIA EN VIVO'}</p>
            <p className="mt-1 truncate font-display text-[26px] font-semibold leading-tight">{draft.name || 'NOMBRE DEL PLATO'}</p>
            <p className="font-grotesk text-[11px] tracking-[0.14em] text-bone/70">
              {CATEGORY_LABELS[draft.category]} · {draft.group || '—'} · {draft.price || '—'}
            </p>
          </div>
        </div>
      </div>

      <PhotoField draft={draft} error={errors.image} />

      <Field label="NOMBRE" id="d-name" error={errors.name}>
        <input
          id="d-name"
          className="field uppercase"
          placeholder="ej. CHAUFA DE POLLO"
          value={draft.name}
          maxLength={60}
          aria-invalid={!!errors.name}
          onChange={(e) => set({ name: e.target.value.toUpperCase() })}
        />
      </Field>

      <Field label="DESCRIPCIÓN" id="d-sub" error={errors.subtitle}>
        <textarea
          id="d-sub"
          rows={2}
          className="field resize-none"
          placeholder="ej. Arroz chaufa al wok con pollo, huevo y cebolla china."
          value={draft.subtitle}
          maxLength={180}
          aria-invalid={!!errors.subtitle}
          onChange={(e) => set({ subtitle: e.target.value })}
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="CATEGORÍA" id="d-cat" error={errors.category}>
          <select
            id="d-cat"
            className="field"
            value={draft.category}
            onChange={(e) => {
              const category = e.target.value as Category
              set({ category, form: DEFAULT_FORM_BY_CATEGORY[category] })
            }}
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c} className="bg-coal">
                {CATEGORY_LABELS[c]}
              </option>
            ))}
          </select>
        </Field>
        <Field label="SUBCATEGORÍA" id="d-group" hint="Ej. Ceviches, Mariscos, Jugos">
          <input id="d-group" className="field" list="d-groups" value={draft.group} onChange={(e) => set({ group: e.target.value })} />
          <datalist id="d-groups">
            {[...new Set(dishes.map((d) => d.group))].map((g) => (
              <option key={g} value={g} />
            ))}
          </datalist>
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="PRESENTACIÓN 3D" id="d-form" error={errors.form} hint="El modelo 3D que acompaña a la foto real">
          <select id="d-form" className="field" value={draft.form} onChange={(e) => set({ form: e.target.value as Dish['form'] })}>
            {FORMS.map((f) => (
              <option key={f} value={f} className="bg-coal">
                {FORM_LABELS[f]}
              </option>
            ))}
          </select>
        </Field>
        <Field label="PROTEÍNA / PIEZA PRINCIPAL" id="d-protein">
          <select id="d-protein" className="field" value={draft.protein} onChange={(e) => set({ protein: e.target.value as Dish['protein'] })}>
            {PROTEINS.map((p) => (
              <option key={p} value={p} className="bg-coal">
                {PROTEIN_LABELS[p]}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <div>
        <span className="field-label">GUARNICIONES EN 3D</span>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Guarniciones">
          {SIDES.map((sd) => {
            const on = draft.sides.includes(sd)
            return (
              <button
                key={sd}
                type="button"
                aria-pressed={on}
                onClick={() => set({ sides: on ? draft.sides.filter((x) => x !== sd) : [...draft.sides, sd] })}
                className={`chip normal-case tracking-[0.06em] transition-colors ${on ? '!border-[color:var(--ca)] !bg-[color:var(--ca)] !text-ink' : 'hover:border-white/30'}`}
              >
                {SIDE_LABELS[sd]}
              </button>
            )
          })}
        </div>
        {draft.form === 'combo' && (
          <div className="mt-3">
            <span className="field-label">PLATOS DEL COMBO (MÁX. 3)</span>
            <div className="flex flex-wrap gap-1.5">
              {COMBO_PARTS.map((f) => {
                const on = draft.parts.includes(f)
                return (
                  <button
                    key={f}
                    type="button"
                    aria-pressed={on}
                    onClick={() => set({ parts: on ? draft.parts.filter((x) => x !== f) : [...draft.parts, f].slice(-3) })}
                    className={`chip normal-case tracking-[0.06em] ${on ? '!border-[color:var(--ca)] !bg-[color:var(--ca)] !text-ink' : ''}`}
                  >
                    {FORM_LABELS[f]}
                  </button>
                )
              })}
            </div>
          </div>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <ColorField label="COLOR PRIMARIO" id="d-c1" value={draft.primary} error={errors.primary} onChange={(v) => set({ primary: v })} />
        <ColorField label="COLOR SECUNDARIO" id="d-c2" value={draft.secondary} error={errors.secondary} onChange={(v) => set({ secondary: v })} />
      </div>

      <PortionsField draft={draft} error={errors.portions} />

      <Field label="ETIQUETA" id="d-badge" error={errors.badge}>
        <select id="d-badge" className="field" value={draft.badge} onChange={(e) => set({ badge: e.target.value as Dish['badge'] })}>
          {BADGES.map((b) => (
            <option key={b} value={b} className="bg-coal">
              {b}
            </option>
          ))}
        </select>
      </Field>

      <Field label="PERFIL DE SABOR" id="d-profile" error={errors.profile} hint="Separa las notas con •">
        <input
          id="d-profile"
          className="field uppercase"
          placeholder="ej. SALTEADO • UMAMI"
          value={draft.profile}
          aria-invalid={!!errors.profile}
          onChange={(e) => set({ profile: e.target.value })}
        />
      </Field>

      <Field label="INGREDIENTES" id="d-ing" error={errors.ingredients} hint="Sepáralos con comas">
        <input
          id="d-ing"
          className="field"
          placeholder="ej. Arroz, Pollo, Huevo, Cebolla china"
          value={ingText}
          aria-invalid={!!errors.ingredients}
          onChange={(e) => {
            setIngText(e.target.value)
            set({ ingredients: e.target.value.split(',').map((i) => i.trim()).filter(Boolean) })
          }}
        />
        {draft.ingredients.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {draft.ingredients.map((i, n) => (
              <span key={`${i}-${n}`} className="chip normal-case tracking-[0.06em]">
                {i}
              </span>
            ))}
          </div>
        )}
      </Field>

      <Field label="ACOMPAÑA CON" id="d-pair" hint="Opcional · bebida sugerida; tiñe la copita del plato 3D">
        <input
          id="d-pair"
          className="field"
          placeholder="ej. Chicha morada o Inca Kola"
          value={draft.pairing}
          onChange={(e) => set({ pairing: e.target.value })}
        />
      </Field>

      <Field label="DESCRIPCIÓN DE LA FOTO" id="d-alt" hint="Texto alternativo de la foto real">
        <input id="d-alt" className="field" value={draft.alt} onChange={(e) => set({ alt: e.target.value })} />
      </Field>

      <div className="sticky bottom-0 -mx-5 flex flex-wrap items-center gap-2 border-t border-white/10 bg-[#0f0d0c]/95 px-5 py-4 sm:-mx-7 sm:px-7">
        <button type="submit" className="btn-accent">
          {isNew ? 'AGREGAR PLATO' : 'GUARDAR CAMBIOS'}
        </button>
        <button
          type="button"
          className="btn-ghost"
          onClick={() => {
            actions.cancelDraft()
            setState({ manageTab: 'CARTA' })
          }}
        >
          CANCELAR
        </button>
        {!isNew && (
          <>
            <span className="flex-1" />
            <button
              type="button"
              className="btn-ghost"
              onClick={() => {
                const id = draft.id
                actions.cancelDraft()
                actions.duplicate(id)
                setState({ manageTab: 'CARTA' })
              }}
            >
              DUPLICAR
            </button>
            {confirmDelete ? (
              <button
                type="button"
                className="btn-danger"
                onClick={() => {
                  const id = draft.id
                  if (actions.remove(id)) setState({ manageTab: 'CARTA' })
                  setConfirmDelete(false)
                }}
              >
                CONFIRMAR ELIMINAR
              </button>
            ) : (
              <button
                type="button"
                className="btn-danger"
                disabled={dishes.length <= 1}
                title={dishes.length <= 1 ? 'Debe quedar al menos un plato en la carta' : undefined}
                onClick={() => setConfirmDelete(true)}
              >
                ELIMINAR
              </button>
            )}
          </>
        )}
      </div>
    </form>
  )
}

/* ───────────────────────────── Pestaña ESCENA Y DATOS ───────────────────────────── */

function Toggle({ label, hint, value, onChange }: { label: string; hint: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={value}
      onClick={() => onChange(!value)}
      className="flex w-full items-center justify-between gap-4 rounded-xl border border-white/10 px-4 py-3 text-left transition-colors hover:border-white/25"
    >
      <span>
        <span className="block font-grotesk text-[12px] font-semibold tracking-[0.14em] text-bone">{label}</span>
        <span className="block text-[12px] text-ash">{hint}</span>
      </span>
      <span className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${value ? 'bg-[color:var(--ca)]' : 'bg-white/15'}`}>
        <span className={`absolute top-1 h-4 w-4 rounded-full bg-white shadow transition-[left] duration-300 ${value ? 'left-6' : 'left-1'}`} />
      </span>
    </button>
  )
}

function Slider({ label, value, min, max, step, onChange }: { label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void }) {
  const id = `s-${label}`
  return (
    <div>
      <div className="flex items-center justify-between">
        <label htmlFor={id} className="field-label !mb-0">
          {label}
        </label>
        <span className="font-grotesk text-[11px] text-bone/80">{Math.round(value * 100)}%</span>
      </div>
      <input id={id} type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="mt-2 w-full" />
    </div>
  )
}

function SceneTab() {
  const settings = useStore((s) => s.settings)
  const dishes = useStore((s) => s.dishes)
  const section = useStore((s) => s.section)
  const fileRef = useRef<HTMLInputElement>(null)
  const [importMsg, setImportMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [confirmReset, setConfirmReset] = useState(false)

  const exportJson = () => {
    const blob = new Blob([menuToJson(dishes, settings)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `hong-kong-carta-${new Date().toISOString().slice(0, 10)}.json`
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
    toast('Carta exportada en JSON.')
  }

  const importJson = async (file: File) => {
    try {
      if (file.size > 1_000_000) throw new Error('El archivo supera 1 MB.')
      const { dishes: list, rejected, settings: s } = parseMenuJson(await file.text())
      actions.replaceAll(list)
      if (s) actions.setSettings(s)
      setImportMsg({
        ok: true,
        text: `${list.length} plato(s) importados${rejected ? ` · ${rejected} descartado(s) por no superar la validación` : ''}.`,
      })
      toast('Carta importada.')
    } catch (err) {
      setImportMsg({ ok: false, text: err instanceof Error ? err.message : 'No se pudo importar el archivo.' })
    }
  }

  return (
    <div className="space-y-8">
      <section className="space-y-3">
        <h3 className="eyebrow">VISUALIZACIÓN</h3>
        <Toggle label="HOTSPOTS 3D" hint="Puntos de interés en la sección Anatomía del plato" value={settings.hotspots} onChange={(v) => actions.setSettings({ hotspots: v })} />
        <Toggle label="ROTACIÓN AUTOMÁTICA" hint="Giro lento y continuo del plato activo" value={settings.autoRotate} onChange={(v) => actions.setSettings({ autoRotate: v })} />
        <div className="rounded-xl border border-white/10 px-4 py-3">
          <p className="font-grotesk text-[12px] font-semibold tracking-[0.14em] text-bone">CALIDAD GRÁFICA</p>
          <p className="mb-3 text-[12px] text-ash">ULTRA: sombras, reflejos y post-procesado · ECO: máxima fluidez</p>
          <div className="seg">
            {(['ULTRA', 'ECO'] as const).map((q) => (
              <button key={q} type="button" aria-pressed={settings.quality === q} onClick={() => actions.setSettings({ quality: q })}>
                {q}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <h3 className="eyebrow">VISTA RÁPIDA DE CÁMARA</h3>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {SECTIONS.map((t, i) => (
            <button
              key={t}
              type="button"
              onClick={() => scrollToSection(i, true)}
              className={`rounded-xl border px-3 py-2.5 text-left transition-colors ${
                section === i ? 'border-[color:var(--ca)] bg-white/[0.06]' : 'border-white/10 hover:border-white/30'
              }`}
            >
              <span className="block font-grotesk text-[10px] font-semibold tracking-[0.18em] text-[color:var(--ca)]">{pad(i + 1)}</span>
              <span className="block truncate font-grotesk text-[11px] tracking-[0.08em] text-bone">{t}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <h3 className="eyebrow">PARÁMETROS GLOBALES DE ESCENA</h3>
        <Slider label="LUZ PRINCIPAL" value={settings.keyLight} min={0.4} max={1.6} step={0.05} onChange={(v) => actions.setSettings({ keyLight: v })} />
        <Slider label="INTENSIDAD CROMÁTICA DEL FONDO" value={settings.ambience} min={0.4} max={1.6} step={0.05} onChange={(v) => actions.setSettings({ ambience: v })} />
        <Slider label="PARTÍCULAS DE AMBIENTE" value={settings.particles} min={0} max={1.5} step={0.05} onChange={(v) => actions.setSettings({ particles: v })} />
      </section>

      <section className="space-y-3">
        <h3 className="eyebrow">DATOS DE LA CARTA</h3>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-ghost" onClick={exportJson}>
            EXPORTAR JSON
          </button>
          <button type="button" className="btn-ghost" onClick={() => fileRef.current?.click()}>
            IMPORTAR JSON
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) importJson(f)
              e.target.value = ''
            }}
          />
          {confirmReset ? (
            <span className="flex flex-wrap items-center gap-2">
              <button type="button" className="btn-danger" onClick={() => { actions.reset(); setConfirmReset(false) }}>
                CONFIRMAR RESTAURAR
              </button>
              <button type="button" className="btn-ghost" onClick={() => setConfirmReset(false)}>
                CANCELAR
              </button>
            </span>
          ) : (
            <button type="button" className="btn-danger" onClick={() => setConfirmReset(true)}>
              RESTAURAR CARTA
            </button>
          )}
        </div>
        {confirmReset && (
          <p className="text-[12.5px] text-ash">Se reemplazará la carta actual por los {DEFAULT_DISHES.length} platos y bebidas originales de Hong Kong.</p>
        )}
        {importMsg && (
          <p className={`rounded-xl px-4 py-3 text-[13px] ${importMsg.ok ? 'bg-emerald-400/10 text-emerald-100' : 'bg-red-500/10 text-red-100'}`} role="status">
            {importMsg.text}
          </p>
        )}
        <p className="text-[12px] text-ash">
          La carta y los ajustes se guardan automáticamente en este navegador (localStorage).
        </p>
      </section>
    </div>
  )
}

/* ───────────────────────────── Porciones y precios ───────────────────────────── */

function PortionsField({ draft, error }: { draft: Dish; error?: string }) {
  const set = (portions: Dish['portions']) => actions.updateDraft({ portions })
  return (
    <div>
      <span className="field-label">PORCIONES Y PRECIOS (S/)</span>
      <div className="space-y-2">
        {draft.portions.map((p, i) => (
          <div key={i} className="flex items-center gap-2">
            <input
              className="field flex-1"
              value={p.label}
              aria-label={`Nombre de la porción ${i + 1}`}
              placeholder="Personal, Familiar, Única…"
              onChange={(e) => set(draft.portions.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))}
            />
            <input
              className="field w-28"
              inputMode="decimal"
              aria-label={`Precio de la porción ${i + 1}`}
              placeholder="Consultar"
              defaultValue={p.price === null ? '' : (p.price / 100).toFixed(2)}
              key={`${draft.id}-${i}`}
              onChange={(e) => set(draft.portions.map((x, j) => (j === i ? { ...x, price: e.target.value.trim() ? parsePrice(e.target.value) : null } : x)))}
            />
            <IconBtn label="Quitar porción" disabled={draft.portions.length <= 1} onClick={() => set(draft.portions.filter((_, j) => j !== i))}>
              <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden><path d="M1 1l8 8M9 1L1 9" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" /></svg>
            </IconBtn>
          </div>
        ))}
      </div>
      <div className="mt-2 flex items-center justify-between">
        <button type="button" className="btn-ghost !px-3 !py-1.5" onClick={() => set([...draft.portions, { label: draft.portions.length === 1 ? 'Familiar' : 'Porción', price: null }])} disabled={draft.portions.length >= 4}>
          + PORCIÓN
        </button>
        <span className="font-grotesk text-[11px] tracking-[0.1em] text-ash">
          En la carta: <span className="text-bone">{draft.price}</span>
          {draft.portions[0]?.price != null && <> · desde {money(Math.min(...draft.portions.map((p) => p.price ?? Infinity)))}</>}
        </span>
      </div>
      {error ? <p className="field-error">{error}</p> : <p className="mt-1 text-[11.5px] text-ash/80">Deja el precio vacío para mostrar “Consultar”.</p>}
    </div>
  )
}
