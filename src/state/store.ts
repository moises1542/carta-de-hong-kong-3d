import { useSyncExternalStore } from 'react'
import {
  type Dish,
  type SceneSettings,
  DEFAULT_DISHES,
  emptyDish,
  loadDishes,
  loadSettings,
  sanitizeSettings,
  saveDishes,
  saveSettings,
  uniqueId,
} from '../data/dishes'

/* ──────────────────────────────────────────────────────────────────────────
 *  Estado reactivo centralizado (micro-store sin dependencias).
 *  - `dishes`  : carta persistida en localStorage
 *  - `draft`   : borrador en edición con vista previa en vivo
 *  - `view`    : carta que se muestra (dishes + borrador aplicado)
 * ────────────────────────────────────────────────────────────────────────── */

export type ManageTab = 'CARTA' | 'EDITAR' | 'ESCENA'

export interface AppState {
  dishes: Dish[]
  view: Dish[]
  activeId: string
  draft: Dish | null
  draftIsNew: boolean
  draftReturnId: string | null
  settings: SceneSettings
  section: number
  /** capa de sección fija actualmente visible (0–4) o -1 durante una transición / en la hoja FAQ */
  activeLayer: number
  /** sentido del último scroll: 1 hacia abajo, -1 hacia arriba */
  scrollDir: 1 | -1
  /** el cursor está sobre el plato 3D activo (para el cursor personalizado) */
  hoverDish: boolean
  /** la hoja de preguntas ya pasa bajo la barra superior: la barra se vuelve sólida */
  navSolid: boolean
  /** comparativa de Estándar: la escena se muestra con luz plana y sin color (cocina convencional) */
  flatLight: boolean
  menuOpen: boolean
  manageOpen: boolean
  manageTab: ManageTab
  reservationOpen: boolean
  activeHotspot: number | null
  toast: { id: number; text: string } | null
}

export const DRAFT_ID = '__draft__'

function buildView(dishes: Dish[], draft: Dish | null, isNew: boolean): Dish[] {
  if (!draft) return dishes
  if (isNew) return [...dishes, { ...draft, id: DRAFT_ID }]
  return dishes.map((d) => (d.id === draft.id ? draft : d))
}

const initialDishes = typeof window !== 'undefined' ? loadDishes() : DEFAULT_DISHES

let state: AppState = {
  dishes: initialDishes,
  view: initialDishes,
  activeId: initialDishes[0].id,
  draft: null,
  draftIsNew: false,
  draftReturnId: null,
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
  if ('dishes' in next || 'draft' in next || 'draftIsNew' in next) {
    state.view = buildView(state.dishes, state.draft, state.draftIsNew)
  }
  if (state.dishes !== prev.dishes && !saveDishes(state.dishes)) {
    window.setTimeout(() => toast('No se pudo guardar en este navegador: el espacio está lleno. Usa fotos más livianas.'), 0)
  }
  if (state.settings !== prev.settings) saveSettings(state.settings)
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

export const selectActiveDish = (s: AppState): Dish =>
  s.view.find((d) => d.id === s.activeId) ?? s.view[0]

export const selectActiveIndex = (s: AppState): number =>
  Math.max(0, s.view.findIndex((d) => d.id === s.activeId))

/* ───────────────────────────────── Acciones ───────────────────────────────── */

let toastSeq = 0
export function toast(text: string) {
  const id = ++toastSeq
  setState({ toast: { id, text } })
  window.setTimeout(() => {
    if (getState().toast?.id === id) setState({ toast: null })
  }, 2600)
}

export const actions = {
  setActive(id: string) {
    if (getState().view.some((d) => d.id === id)) setState({ activeId: id, activeHotspot: null })
  },
  step(dir: 1 | -1) {
    const s = getState()
    const i = selectActiveIndex(s)
    const n = s.view.length
    actions.setActive(s.view[(i + dir + n) % n].id)
  },

  /* ── CRUD ── */
  duplicate(id: string) {
    const s = getState()
    const src = s.dishes.find((d) => d.id === id)
    if (!src) return
    const name = `${src.name} (TEMPORADA)`.slice(0, 42)
    const copy: Dish = {
      ...src,
      ingredients: [...src.ingredients],
      name,
      id: uniqueId(name, s.dishes.map((d) => d.id)),
      badge: 'SEASONAL',
    }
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
    const dishes = DEFAULT_DISHES.map((d) => ({ ...d, ingredients: [...d.ingredients] }))
    setState({ dishes, activeId: dishes[0].id, draft: null, draftIsNew: false })
    toast('Carta inicial de BRASA & SAL restaurada.')
  },
  replaceAll(dishes: Dish[]) {
    setState({ dishes, activeId: dishes[0].id, draft: null, draftIsNew: false })
  },

  /* ── Borrador con vista previa en vivo ── */
  startNew() {
    const s = getState()
    setState({
      draft: emptyDish(),
      draftIsNew: true,
      draftReturnId: s.activeId,
      activeId: DRAFT_ID,
      manageTab: 'EDITAR',
    })
  },
  startEdit(id: string) {
    const s = getState()
    const d = s.dishes.find((x) => x.id === id)
    if (!d) return
    setState({
      draft: { ...d, ingredients: [...d.ingredients] },
      draftIsNew: false,
      draftReturnId: s.activeId,
      activeId: id,
      manageTab: 'EDITAR',
    })
  },
  updateDraft(patch: Partial<Dish>) {
    const s = getState()
    if (!s.draft) return
    setState({ draft: { ...s.draft, ...patch } })
  },
  commitDraft(): string | null {
    const s = getState()
    if (!s.draft) return null
    const clean: Dish = {
      ...s.draft,
      name: s.draft.name.trim().toUpperCase(),
      subtitle: s.draft.subtitle.trim(),
      time: s.draft.time.trim().toUpperCase(),
      profile: s.draft.profile.trim().toUpperCase(),
      price: s.draft.price.trim(),
      pairing: s.draft.pairing.trim(),
      primary: s.draft.primary.toUpperCase(),
      secondary: s.draft.secondary.toUpperCase(),
      ingredients: s.draft.ingredients.map((i) => i.trim()).filter(Boolean),
    }
    if (s.draftIsNew) {
      clean.id = uniqueId(clean.name, s.dishes.map((d) => d.id))
      setState({ dishes: [...s.dishes, clean], draft: null, draftIsNew: false, activeId: clean.id })
      toast(`${clean.name} agregado a la carta.`)
    } else {
      setState({
        dishes: s.dishes.map((d) => (d.id === clean.id ? clean : d)),
        draft: null,
        draftIsNew: false,
        activeId: clean.id,
      })
      toast('Cambios guardados.')
    }
    return clean.id
  },
  cancelDraft() {
    const s = getState()
    if (!s.draft) return
    const back =
      s.draftReturnId && s.dishes.some((d) => d.id === s.draftReturnId)
        ? s.draftReturnId
        : s.draftIsNew
          ? s.dishes[0].id
          : s.draft.id
    setState({ draft: null, draftIsNew: false, activeId: back })
  },

  /* ── Ajustes ── */
  setSettings(patch: Partial<SceneSettings>) {
    setState({ settings: sanitizeSettings({ ...getState().settings, ...patch }) })
  },

  /* ── UI ── */
  openMenu: () => setState({ menuOpen: true, manageOpen: false, reservationOpen: false }),
  openManage: (tab: ManageTab = 'CARTA') =>
    setState({ manageOpen: true, manageTab: tab, menuOpen: false, reservationOpen: false }),
  openReservation: () => setState({ reservationOpen: true, menuOpen: false, manageOpen: false }),
  closeAll() {
    const s = getState()
    if (s.draft) actions.cancelDraft()
    setState({ menuOpen: false, manageOpen: false, reservationOpen: false })
  },
}
