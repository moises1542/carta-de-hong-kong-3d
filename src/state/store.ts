import { useSyncExternalStore } from 'react'
import {
  type Category,
  type Dish,
  type SceneSettings,
  DEFAULT_DISHES,
  cloneDish,
  emptyDish,
  loadDishes,
  loadSettings,
  priceLabel,
  safeGet,
  safeSet,
  sanitizeSettings,
  saveDishes,
  saveSettings,
  uniqueId,
} from '../data/dishes'
import { type Offer, DEFAULT_OFFERS, loadOffers, saveOffers } from '../data/offers'

/* ──────────────────────────────────────────────────────────────────────────
 *  Estado reactivo centralizado (micro-store sin dependencias).
 *  - `dishes`  : carta persistida en localStorage
 *  - `draft`   : borrador en edición con vista previa en vivo
 *  - `results` : carta filtrada (categoría, subcategoría, búsqueda)
 *  - `view`    : platos de la escena 3D (resultados + borrador aplicado)
 *  - `cart`    : "Mi selección" (carrito de demostración, como en Hong Kong)
 *  - `offers`  : especiales y promociones del día
 * ────────────────────────────────────────────────────────────────────────── */

export type ManageTab = 'CARTA' | 'EDITAR' | 'OFERTAS' | 'ESCENA'
export type Delivery = 'delivery' | 'pickup'

export interface MenuFilter {
  category: Category | 'TODAS'
  group: string | null
  query: string
}

export interface CartLine {
  key: string
  /** id del plato o de la oferta */
  refId: string
  name: string
  portion: string
  price: number
  qty: number
  image: string
}

export interface AppState {
  dishes: Dish[]
  results: Dish[]
  view: Dish[]
  filter: MenuFilter
  activeId: string
  draft: Dish | null
  draftIsNew: boolean
  draftReturnId: string | null
  /** porción elegida por plato (índice) */
  portionSel: Record<string, number>
  cart: CartLine[]
  delivery: Delivery | null
  offers: Offer[]
  settings: SceneSettings
  section: number
  activeLayer: number
  scrollDir: 1 | -1
  hoverDish: boolean
  navSolid: boolean
  flatLight: boolean
  menuOpen: boolean
  manageOpen: boolean
  manageTab: ManageTab
  reservationOpen: boolean
  cartOpen: boolean
  deliveryOpen: boolean
  photoOpen: boolean
  creditsOpen: boolean
  activeHotspot: number | null
  toast: { id: number; text: string } | null
}

export const DRAFT_ID = '__draft__'

const norm = (t: string) =>
  t
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()

export function matches(d: Dish, f: MenuFilter): boolean {
  if (f.category !== 'TODAS' && d.category !== f.category) return false
  if (f.group && d.group !== f.group) return false
  const q = norm(f.query)
  if (!q) return true
  const hay = norm(`${d.name} ${d.group} ${d.subtitle} ${d.ingredients.join(' ')} ${d.portions.map((p) => p.label).join(' ')}`)
  return q.split(/\s+/).every((w) => hay.includes(w))
}

function derive(s: AppState): Pick<AppState, 'results' | 'view' | 'activeId'> {
  const results = s.dishes.filter((d) => matches(d, s.filter))
  let base = results.length ? results : s.view.filter((d) => d.id !== DRAFT_ID)
  if (base.length === 0) base = s.dishes
  let view = base
  if (s.draft) {
    if (s.draftIsNew) view = [...base, { ...s.draft, id: DRAFT_ID }]
    else view = base.some((d) => d.id === s.draft!.id) ? base.map((d) => (d.id === s.draft!.id ? s.draft! : d)) : [...base, s.draft]
  } else {
    // el plato en escena siempre refleja la versión guardada
    view = base.map((d) => s.dishes.find((x) => x.id === d.id) ?? d)
  }
  const activeId = view.some((d) => d.id === s.activeId) ? s.activeId : view[0].id
  return { results, view, activeId }
}

const CART_KEY = 'hong-kong:seleccion:v1'
const DELIVERY_KEY = 'hong-kong:entrega:v1'

function loadCart(): CartLine[] {
  try {
    const list = JSON.parse(safeGet(CART_KEY) || '[]')
    return Array.isArray(list)
      ? list.filter((l) => l && typeof l.key === 'string' && typeof l.price === 'number' && l.qty > 0).map((l) => ({ ...l, qty: Math.min(99, Math.round(l.qty)) }))
      : []
  } catch {
    return []
  }
}

const initialDishes = typeof window !== 'undefined' ? loadDishes() : DEFAULT_DISHES

let state: AppState = {
  dishes: initialDishes,
  results: initialDishes,
  view: initialDishes,
  filter: { category: 'TODAS', group: null, query: '' },
  activeId: initialDishes[0].id,
  draft: null,
  draftIsNew: false,
  draftReturnId: null,
  portionSel: {},
  cart: typeof window !== 'undefined' ? loadCart() : [],
  delivery: typeof window !== 'undefined' ? ((safeGet(DELIVERY_KEY) as Delivery | null) ?? null) : null,
  offers: typeof window !== 'undefined' ? loadOffers() : DEFAULT_OFFERS,
  settings: typeof window !== 'undefined' ? loadSettings() : sanitizeSettings({}),
  section: 0,
  activeLayer: 0,
  scrollDir: 1,
  hoverDish: false,
  navSolid: false,
  flatLight: false,
  menuOpen: false,
  manageOpen: false,
  manageTab: 'CARTA',
  reservationOpen: false,
  cartOpen: false,
  deliveryOpen: false,
  photoOpen: false,
  creditsOpen: false,
  activeHotspot: null,
  toast: null,
}

const listeners = new Set<() => void>()

export function getState() {
  return state
}

export function setState(patch: Partial<AppState> | ((s: AppState) => Partial<AppState>)) {
  const next = typeof patch === 'function' ? patch(state) : patch
  const prev = state
  state = { ...state, ...next }
  if ('dishes' in next || 'draft' in next || 'draftIsNew' in next || 'filter' in next || 'activeId' in next) {
    state = { ...state, ...derive(state) }
  }
  if (state.dishes !== prev.dishes && !saveDishes(state.dishes)) {
    window.setTimeout(() => toast('No se pudo guardar en este navegador: el espacio está lleno. Usa fotos más livianas.'), 0)
  }
  if (state.settings !== prev.settings) saveSettings(state.settings)
  if (state.cart !== prev.cart) safeSet(CART_KEY, JSON.stringify(state.cart))
  if (state.offers !== prev.offers) saveOffers(state.offers)
  if (state.delivery !== prev.delivery && state.delivery) safeSet(DELIVERY_KEY, state.delivery)
  listeners.forEach((l) => l())
}

export function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useStore<T>(selector: (s: AppState) => T): T {
  return useSyncExternalStore(subscribe, () => selector(state), () => selector(state))
}

/* ──────────────────────────────── Selectores ──────────────────────────────── */

export const selectActiveDish = (s: AppState): Dish => s.view.find((d) => d.id === s.activeId) ?? s.view[0]

export const selectActiveIndex = (s: AppState): number => Math.max(0, s.view.findIndex((d) => d.id === s.activeId))

export const selectCartCount = (s: AppState) => s.cart.reduce((n, l) => n + l.qty, 0)
export const selectCartTotal = (s: AppState) => s.cart.reduce((n, l) => n + l.qty * l.price, 0)

/* ───────────────────────────────── Acciones ───────────────────────────────── */

let toastSeq = 0
export function toast(text: string) {
  const id = ++toastSeq
  setState({ toast: { id, text } })
  window.setTimeout(() => {
    if (getState().toast?.id === id) setState({ toast: null })
  }, 2600)
}

const finalize = (d: Dish): Dish => ({ ...d, price: priceLabel(d.portions) })

export const actions = {
  setActive(id: string) {
    const s = getState()
    if (s.view.some((d) => d.id === id)) {
      setState({ activeId: id, activeHotspot: null })
      return
    }
    // plato fuera del filtro actual (p. ej. desde una oferta): se limpia el filtro
    if (s.dishes.some((d) => d.id === id)) setState({ filter: { category: 'TODAS', group: null, query: '' }, activeId: id, activeHotspot: null })
  },
  step(dir: 1 | -1) {
    const s = getState()
    const i = selectActiveIndex(s)
    const n = s.view.length
    actions.setActive(s.view[(i + dir + n) % n].id)
  },
  setFilter(patch: Partial<MenuFilter>) {
    const f = { ...getState().filter, ...patch }
    if ('category' in patch && !('group' in patch)) f.group = null
    setState({ filter: f })
  },
  setPortion(id: string, index: number) {
    setState((s) => ({ portionSel: { ...s.portionSel, [id]: index } }))
  },

  /* ── Mi selección ── */
  addDish(id: string, portionIndex?: number) {
    const s = getState()
    const d = s.dishes.find((x) => x.id === id)
    if (!d) return
    const pi = Math.min(d.portions.length - 1, portionIndex ?? s.portionSel[id] ?? 0)
    const p = d.portions[pi]
    if (p.price === null) {
      toast(`${d.name}: precio por confirmar con el restaurante.`)
      return
    }
    actions.addLine({ key: `${d.id}:${p.label}`, refId: d.id, name: d.name, portion: d.portions.length > 1 ? p.label : '', price: p.price, qty: 1, image: d.image })
    toast(`${d.name}${d.portions.length > 1 ? ` · ${p.label}` : ''} agregado a tu selección.`)
  },
  addOffer(id: string) {
    const o = getState().offers.find((x) => x.id === id)
    if (!o) return
    actions.addLine({ key: `oferta:${o.id}`, refId: o.id, name: o.name.toUpperCase(), portion: o.type === 'especial' ? 'Especial del día' : 'Promoción', price: o.price, qty: 1, image: o.image })
    toast(`${o.name} agregado a tu selección.`)
  },
  addLine(line: CartLine) {
    const s = getState()
    const found = s.cart.find((l) => l.key === line.key)
    const cart = found ? s.cart.map((l) => (l.key === line.key ? { ...l, qty: Math.min(99, l.qty + 1) } : l)) : [...s.cart, line]
    setState({ cart })
  },
  setQty(key: string, qty: number) {
    const s = getState()
    const cart = qty <= 0 ? s.cart.filter((l) => l.key !== key) : s.cart.map((l) => (l.key === key ? { ...l, qty: Math.min(99, qty) } : l))
    setState({ cart })
  },
  clearCart() {
    setState({ cart: [] })
  },
  setDelivery(delivery: Delivery) {
    setState({ delivery, deliveryOpen: false })
    toast(delivery === 'delivery' ? 'Preferencia guardada: Delivery.' : 'Preferencia guardada: Recojo en local.')
  },

  /* ── Ofertas ── */
  saveOffer(o: Offer) {
    const s = getState()
    const exists = s.offers.some((x) => x.id === o.id)
    setState({ offers: exists ? s.offers.map((x) => (x.id === o.id ? o : x)) : [...s.offers, o] })
    toast(exists ? 'Publicación actualizada.' : 'Publicación creada.')
  },
  removeOffer(id: string) {
    setState((s) => ({ offers: s.offers.filter((o) => o.id !== id) }))
    toast('Publicación eliminada.')
  },
  resetOffers() {
    setState({ offers: DEFAULT_OFFERS.map((o) => ({ ...o })) })
  },

  /* ── CRUD ── */
  duplicate(id: string) {
    const s = getState()
    const src = s.dishes.find((d) => d.id === id)
    if (!src) return
    const name = `${src.name} (COPIA)`.slice(0, 60)
    const copy: Dish = { ...cloneDish(src), name, id: uniqueId(name, s.dishes.map((d) => d.id)), badge: 'NUEVO' }
    const idx = s.dishes.findIndex((d) => d.id === id)
    const dishes = [...s.dishes]
    dishes.splice(idx + 1, 0, copy)
    setState({ dishes, activeId: copy.id })
    toast(`Variante creada: ${copy.name}`)
  },
  remove(id: string): boolean {
    const s = getState()
    if (s.dishes.length <= 1) {
      toast('La carta necesita al menos un plato. Agrega otro antes de eliminar este.')
      return false
    }
    const idx = s.dishes.findIndex((d) => d.id === id)
    const dishes = s.dishes.filter((d) => d.id !== id)
    const activeId = s.activeId === id ? dishes[Math.min(idx, dishes.length - 1)].id : s.activeId
    const draftPatch = s.draft?.id === id ? { draft: null, draftIsNew: false } : {}
    setState({ dishes, activeId, ...draftPatch })
    toast('Plato eliminado de la carta.')
    return true
  },
  move(id: string, dir: -1 | 1) {
    const s = getState()
    const i = s.dishes.findIndex((d) => d.id === id)
    const j = i + dir
    if (i < 0 || j < 0 || j >= s.dishes.length) return
    const dishes = [...s.dishes]
    ;[dishes[i], dishes[j]] = [dishes[j], dishes[i]]
    setState({ dishes })
  },
  reset() {
    const dishes = DEFAULT_DISHES.map(cloneDish)
    setState({ dishes, activeId: dishes[0].id, draft: null, draftIsNew: false, filter: { category: 'TODAS', group: null, query: '' } })
    toast('Carta original de Hong Kong restaurada.')
  },
  replaceAll(dishes: Dish[]) {
    setState({ dishes, activeId: dishes[0].id, draft: null, draftIsNew: false, filter: { category: 'TODAS', group: null, query: '' } })
  },

  /* ── Borrador con vista previa en vivo ── */
  startNew() {
    const s = getState()
    setState({ draft: emptyDish(), draftIsNew: true, draftReturnId: s.activeId, activeId: DRAFT_ID, manageTab: 'EDITAR' })
  },
  startEdit(id: string) {
    const s = getState()
    const d = s.dishes.find((x) => x.id === id)
    if (!d) return
    setState({ draft: cloneDish(d), draftIsNew: false, draftReturnId: s.activeId, activeId: id, manageTab: 'EDITAR' })
  },
  updateDraft(patch: Partial<Dish>) {
    const s = getState()
    if (!s.draft) return
    setState({ draft: finalize({ ...s.draft, ...patch }) })
  },
  commitDraft(): string | null {
    const s = getState()
    if (!s.draft) return null
    const clean: Dish = finalize({
      ...s.draft,
      name: s.draft.name.trim().toUpperCase(),
      subtitle: s.draft.subtitle.trim(),
      group: s.draft.group.trim() || 'Carta',
      profile: s.draft.profile.trim().toUpperCase(),
      pairing: s.draft.pairing.trim(),
      primary: s.draft.primary.toUpperCase(),
      secondary: s.draft.secondary.toUpperCase(),
      ingredients: s.draft.ingredients.map((i) => i.trim()).filter(Boolean),
      portions: s.draft.portions.map((p) => ({ label: p.label.trim() || 'Única', price: p.price })),
    })
    if (s.draftIsNew) {
      clean.id = uniqueId(clean.name, s.dishes.map((d) => d.id))
      setState({ dishes: [...s.dishes, clean], draft: null, draftIsNew: false, activeId: clean.id })
      toast(`${clean.name} agregado a la carta.`)
    } else {
      setState({ dishes: s.dishes.map((d) => (d.id === clean.id ? clean : d)), draft: null, draftIsNew: false, activeId: clean.id })
      toast('Cambios guardados.')
    }
    return clean.id
  },
  cancelDraft() {
    const s = getState()
    if (!s.draft) return
    const back =
      s.draftReturnId && s.dishes.some((d) => d.id === s.draftReturnId) ? s.draftReturnId : s.draftIsNew ? s.dishes[0].id : s.draft.id
    setState({ draft: null, draftIsNew: false, activeId: back })
  },

  /* ── Ajustes ── */
  setSettings(patch: Partial<SceneSettings>) {
    setState({ settings: sanitizeSettings({ ...getState().settings, ...patch }) })
  },

  /* ── UI ── */
  openMenu: () => setState({ menuOpen: true, manageOpen: false, reservationOpen: false, cartOpen: false }),
  openManage: (tab: ManageTab = 'CARTA') =>
    setState({ manageOpen: true, manageTab: tab, menuOpen: false, reservationOpen: false, cartOpen: false }),
  openReservation: () => setState({ reservationOpen: true, menuOpen: false, manageOpen: false, cartOpen: false }),
  openCart: () => setState({ cartOpen: true, menuOpen: false, manageOpen: false, reservationOpen: false }),
  closeAll() {
    const s = getState()
    if (s.draft) actions.cancelDraft()
    setState({ menuOpen: false, manageOpen: false, reservationOpen: false, cartOpen: false, deliveryOpen: false, photoOpen: false, creditsOpen: false })
  },
}

if (import.meta.env.DEV && typeof window !== 'undefined') {
  ;(window as unknown as { __hk: unknown }).__hk = { actions, getState, setState }
}
