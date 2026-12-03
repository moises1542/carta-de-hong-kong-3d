/* ──────────────────────────────────────────────────────────────────────────
 *  RESTAURANTE HONG KONG — Modelo de datos de la carta
 *  Tipos, carta por defecto, validación de esquema y persistencia local.
 * ────────────────────────────────────────────────────────────────────────── */

import { CARTA_HONG_KONG } from './carta-hong-kong'

export const CATEGORIES = ['DESAYUNOS', 'ESPECIALIDADES', 'CRIOLLOS', 'BEBIDAS'] as const
export type Category = (typeof CATEGORIES)[number]

export const CATEGORY_LABELS: Record<Category, string> = {
  DESAYUNOS: 'Desayunos',
  ESPECIALIDADES: 'Especialidades del mar',
  CRIOLLOS: 'Platos criollos',
  BEBIDAS: 'Bebidas',
}

export const BADGES = ['RECOMENDADO', 'PARA COMPARTIR', 'NUEVO', 'NINGUNO'] as const
export type Badge = (typeof BADGES)[number]

/** Presentación 3D procedural que usa cada plato. */
export const FORMS = [
  'lomo', 'saltado', 'tallarin', 'arroz', 'guiso', 'bistec', 'apanado', 'filete', 'pescadoFrito',
  'ceviche', 'jalea', 'chicharron', 'combo', 'olivo', 'sopa', 'cazuela', 'causa', 'huancaina',
  'croqueta', 'ensalada', 'tortilla', 'torreja', 'tamal', 'sandwich',
  'jugo', 'taza', 'jarra', 'botella', 'copa', 'frozen', 'sour',
  'tacacho', 'aji', 'pulpo', 'pescado', 'corte', 'postre', 'coctel', 'foto',
] as const
export type DishForm = (typeof FORMS)[number]

export const FORM_LABELS: Record<DishForm, string> = {
  lomo: 'Lomo saltado (res)',
  saltado: 'Saltado al wok',
  tallarin: 'Tallarín saltado',
  arroz: 'Arroz / chaufa',
  guiso: 'Guiso o picante con salsa',
  bistec: 'Bisteck / plancha',
  apanado: 'Apanado / milanesa',
  filete: 'Filete de pescado',
  pescadoFrito: 'Pescado entero frito',
  ceviche: 'Ceviche',
  jalea: 'Jalea',
  chicharron: 'Chicharrón / frituras',
  combo: 'Combo (dúo o trío)',
  olivo: 'Láminas al olivo',
  sopa: 'Sopa / chupe',
  cazuela: 'Sudado / parihuela',
  causa: 'Causa',
  huancaina: 'A la huancaína',
  croqueta: 'Papa rellena',
  ensalada: 'Ensalada',
  tortilla: 'Tortilla',
  torreja: 'Torrejas',
  tamal: 'Tamal',
  sandwich: 'Sándwich',
  jugo: 'Jugo en vaso',
  taza: 'Bebida caliente en taza',
  jarra: 'Jarra de 1 litro',
  botella: 'Botella con vaso',
  copa: 'Copa de vino',
  frozen: 'Frozen / granizado',
  sour: 'Sour / cóctel',
  tacacho: 'Tacacho con cecina',
  aji: 'Ají de gallina',
  pulpo: 'Tentáculo a la brasa',
  pescado: 'Tiradito',
  corte: 'Corte a la parrilla',
  postre: 'Postre',
  coctel: 'Cóctel en copa',
  foto: 'Fotografía en cartela (sin 3D)',
}

export const PROTEINS = ['ninguna', 'res', 'pollo', 'presa', 'cerdo', 'pescado', 'camaron', 'mariscos', 'calamar', 'pulpo', 'queso', 'verduras', 'palta', 'papa', 'yuca', 'gaseosa'] as const
export type Protein = (typeof PROTEINS)[number]
export const PROTEIN_LABELS: Record<Protein, string> = {
  ninguna: 'Ninguna',
  res: 'Res',
  pollo: 'Pollo',
  presa: 'Presas de pollo',
  cerdo: 'Cerdo',
  pescado: 'Pescado',
  camaron: 'Camarones',
  mariscos: 'Mariscos mixtos',
  calamar: 'Calamar',
  pulpo: 'Pulpo',
  queso: 'Queso',
  verduras: 'Verduras',
  palta: 'Palta',
  papa: 'Papa',
  yuca: 'Yuca',
  gaseosa: 'Gaseosa (botella clara)',
}

export const SIDES = ['arroz', 'papas', 'ensalada', 'lechuga', 'sarza', 'yuca', 'camote', 'choclo', 'huevo', 'platano', 'limon', 'cebolla', 'pan', 'salsa', 'fideos', 'chicharron'] as const
export type Side = (typeof SIDES)[number]
export const SIDE_LABELS: Record<Side, string> = {
  arroz: 'Arroz',
  papas: 'Papas fritas',
  ensalada: 'Ensalada',
  lechuga: 'Lechuga',
  sarza: 'Sarza criolla',
  yuca: 'Yuca',
  camote: 'Camote',
  choclo: 'Choclo',
  huevo: 'Huevo',
  platano: 'Plátano frito',
  limon: 'Limón',
  cebolla: 'Cebolla salteada',
  pan: 'Pan',
  salsa: 'Salsa (color secundario)',
  fideos: 'Fideos',
  chicharron: 'Chicharrón encima',
}

/** Formas que se pueden combinar dentro de un combo. */
export const COMBO_PARTS = ['ceviche', 'jalea', 'arroz', 'chicharron', 'causa'] as const satisfies readonly DishForm[]

export interface Portion {
  label: string
  /** precio en céntimos; null = consultar */
  price: number | null
}

export interface Dish {
  id: string
  name: string
  subtitle: string
  category: Category
  /** subcategoría de la carta (Jugos, Ceviches, Mariscos…) */
  group: string
  form: DishForm
  protein: Protein
  sides: Side[]
  /** solo para combos: presentaciones que se sirven juntas */
  parts: DishForm[]
  primary: string
  secondary: string
  profile: string
  portions: Portion[]
  /** precio mostrado (se calcula a partir de las porciones) */
  price: string
  ingredients: string[]
  badge: Badge
  pairing: string
  /** foto real: ruta en /public, URL https o data URL subida desde MANAGE */
  image: string
  /** fotos extra (componentes de un combo) */
  photos: string[]
  /** descripción de la foto */
  alt: string
}

export type DishSeed = Omit<Dish, 'price' | 'form' | 'protein' | 'sides' | 'parts' | 'category' | 'badge'> & {
  form: string
  protein: string
  sides: string[]
  parts: string[]
  category: string
  badge: string
}

export interface SceneSettings {
  hotspots: boolean
  autoRotate: boolean
  quality: 'ULTRA' | 'ECO'
  keyLight: number // 0.4 – 1.6
  ambience: number // 0.4 – 1.6 (intensidad cromática del fondo)
  particles: number // 0 – 1.5
}

export const DEFAULT_SETTINGS: SceneSettings = {
  hotspots: true,
  autoRotate: false,
  quality: 'ULTRA',
  keyLight: 1,
  ambience: 1,
  particles: 1,
}

/* ─────────────────────────────── Precios ─────────────────────────────── */

export const money = (cents: number) => `S/ ${(cents / 100).toFixed(2)}`

export function priceLabel(portions: Portion[]): string {
  const known = portions.map((p) => p.price).filter((p): p is number => p !== null)
  if (known.length === 0) return 'Consultar'
  const min = Math.min(...known)
  return known.length > 1 && known.some((p) => p !== min) ? `Desde ${money(min)}` : money(min)
}

/** "S/ 38.00", "38", "38.5" → céntimos */
export function parsePrice(text: string): number | null {
  const m = text.replace(',', '.').match(/(\d+(?:\.\d{1,2})?)/)
  return m ? Math.round(parseFloat(m[1]) * 100) : null
}

/* ─────────────────────────────── Helpers ─────────────────────────────── */

export const HEX_RE = /^#([0-9a-f]{6})$/i

export function slugify(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/&/g, 'y')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 40)
}

export function uniqueId(name: string, taken: string[]): string {
  const base = slugify(name) || 'plato'
  let id = base
  let n = 2
  while (taken.includes(id)) id = `${base}-${n++}`
  return id
}

export const DEFAULT_FORM_BY_CATEGORY: Record<Category, DishForm> = {
  DESAYUNOS: 'tortilla',
  ESPECIALIDADES: 'ceviche',
  CRIOLLOS: 'saltado',
  BEBIDAS: 'jugo',
}

export function emptyDish(): Dish {
  return {
    id: '',
    name: '',
    subtitle: '',
    category: 'CRIOLLOS',
    group: 'Platos principales',
    form: 'saltado',
    protein: 'res',
    sides: ['arroz', 'papas'],
    parts: [],
    primary: '#C9302A',
    secondary: '#E8743B',
    profile: 'SALTEADO • UMAMI',
    portions: [{ label: 'Única', price: 2500 }],
    price: money(2500),
    ingredients: [],
    badge: 'NINGUNO',
    pairing: '',
    image: '',
    photos: [],
    alt: '',
  }
}

const IMAGE_RE = /^(data:image\/(png|jpe?g|webp|gif|avif);base64,|https?:\/\/|\/|\.\/|dishes\/|hk\/)/i

/** Convierte la ruta guardada en una URL utilizable por <img> y por la escena 3D. */
export function resolveImage(src: string): string {
  if (!src) return ''
  if (/^(data:|https?:|\/)/i.test(src)) return src
  return import.meta.env.BASE_URL + src.replace(/^\.\//, '')
}

/* ─────────────────────────── Esquema de validación ─────────────────────────── */

export type DishErrors = Partial<Record<keyof Dish, string>>

export function validateDish(d: Partial<Dish>): DishErrors {
  const e: DishErrors = {}
  const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '')
  if (str(d.name).length < 2) e.name = 'El nombre necesita al menos 2 caracteres.'
  else if (str(d.name).length > 60) e.name = 'Máximo 60 caracteres.'
  if (str(d.subtitle).length > 180) e.subtitle = 'Máximo 180 caracteres.'
  if (!CATEGORIES.includes(d.category as Category)) e.category = 'Categoría no válida.'
  if (!FORMS.includes(d.form as DishForm)) e.form = 'Presentación 3D no válida.'
  if (!HEX_RE.test(str(d.primary))) e.primary = 'Usa un color hex de 6 dígitos (#RRGGBB).'
  if (!HEX_RE.test(str(d.secondary))) e.secondary = 'Usa un color hex de 6 dígitos (#RRGGBB).'
  if (!Array.isArray(d.portions) || d.portions.length === 0) e.portions = 'Agrega al menos una porción.'
  else if (d.portions.some((p) => !str(p.label) || (p.price !== null && (!Number.isFinite(p.price) || p.price < 0))))
    e.portions = 'Cada porción necesita nombre y un precio válido (o vacío para "consultar").'
  if (!BADGES.includes(d.badge as Badge)) e.badge = 'Etiqueta no válida.'
  const img = str(d.image)
  if (img && !IMAGE_RE.test(img)) e.image = 'Usa una imagen subida o una URL que empiece por https://'
  else if (d.form === 'foto' && !img) e.image = 'La presentación fotográfica necesita una foto.'
  return e
}

const pick = <T extends string>(list: readonly T[], v: unknown, def: T): T =>
  (list as readonly string[]).includes(String(v)) ? (v as T) : def

/** Normaliza un objeto desconocido (p. ej. JSON importado) a un Dish válido o null. */
export function coerceDish(raw: unknown): Dish | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Record<string, unknown>
  const category = pick(CATEGORIES, r.category, 'CRIOLLOS')
  const strList = (v: unknown) =>
    Array.isArray(v) ? v.map((i) => String(i).trim()).filter(Boolean) : String(v ?? '').split(',').map((i) => i.trim()).filter(Boolean)
  let portions: Portion[] = Array.isArray(r.portions)
    ? r.portions
        .filter((p): p is Record<string, unknown> => !!p && typeof p === 'object')
        .map((p) => ({
          label: String(p.label ?? 'Única').trim() || 'Única',
          price: p.price === null || p.price === undefined || p.price === '' ? null : Math.round(Number(p.price)),
        }))
    : []
  if (portions.length === 0) portions = [{ label: 'Única', price: typeof r.price === 'string' ? parsePrice(r.price) : null }]
  const d: Dish = {
    id: typeof r.id === 'string' ? r.id : '',
    name: String(r.name ?? '').trim().toUpperCase(),
    subtitle: String(r.subtitle ?? '').trim(),
    category,
    group: String(r.group ?? '').trim() || 'Carta',
    form: pick(FORMS, r.form, DEFAULT_FORM_BY_CATEGORY[category]),
    protein: pick(PROTEINS, r.protein, 'ninguna'),
    sides: strList(r.sides).filter((s): s is Side => (SIDES as readonly string[]).includes(s)),
    parts: strList(r.parts).filter((s): s is DishForm => (COMBO_PARTS as readonly string[]).includes(s)),
    primary: String(r.primary ?? '').trim(),
    secondary: String(r.secondary ?? '').trim(),
    profile: String(r.profile ?? '').trim(),
    portions,
    price: priceLabel(portions),
    ingredients: strList(r.ingredients),
    badge: pick(BADGES, r.badge, 'NINGUNO'),
    pairing: String(r.pairing ?? '').trim(),
    image: typeof r.image === 'string' ? r.image.trim() : '',
    photos: strList(r.photos),
    alt: String(r.alt ?? '').trim(),
  }
  return Object.keys(validateDish(d)).length === 0 ? d : null
}

export const DEFAULT_DISHES: Dish[] = CARTA_HONG_KONG.map((s) => coerceDish(s)).filter((d): d is Dish => d !== null)

export const cloneDish = (d: Dish): Dish => ({
  ...d,
  ingredients: [...d.ingredients],
  sides: [...d.sides],
  parts: [...d.parts],
  photos: [...d.photos],
  portions: d.portions.map((p) => ({ ...p })),
})

export interface ImportResult {
  dishes: Dish[]
  rejected: number
  settings?: Partial<SceneSettings>
}

export function parseMenuJson(text: string): ImportResult {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    throw new Error('El archivo no es un JSON válido.')
  }
  const list = Array.isArray(data)
    ? data
    : data && typeof data === 'object' && Array.isArray((data as { dishes?: unknown }).dishes)
      ? (data as { dishes: unknown[] }).dishes
      : null
  if (!list) throw new Error('No se encontró una lista de platos ("dishes").')
  const out: Dish[] = []
  let rejected = 0
  for (const raw of list) {
    const d = coerceDish(raw)
    if (!d) {
      rejected++
      continue
    }
    d.id = uniqueId(d.id || d.name, out.map((x) => x.id))
    out.push(d)
  }
  if (out.length === 0) throw new Error('Ningún plato del archivo superó la validación.')
  const settings =
    data && typeof data === 'object' && !Array.isArray(data)
      ? ((data as { settings?: Partial<SceneSettings> }).settings ?? undefined)
      : undefined
  return { dishes: out, rejected, settings }
}

export function menuToJson(dishes: Dish[], settings: SceneSettings): string {
  return JSON.stringify({ brand: 'RESTAURANTE HONG KONG', version: 3, exportedAt: new Date().toISOString(), settings, dishes }, null, 2)
}

/* ──────────────────────────── Persistencia local ──────────────────────────── */

const MENU_KEY = 'hong-kong:carta:v3'
const SETTINGS_KEY = 'hong-kong:ajustes:v1'

export function safeGet(key: string): string | null {
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}
export function safeSet(key: string, value: string): boolean {
  try {
    window.localStorage.setItem(key, value)
    return true
  } catch {
    /* almacenamiento lleno o no disponible (modo privado) */
    return false
  }
}

export function loadDishes(): Dish[] {
  const raw = safeGet(MENU_KEY)
  if (!raw) return DEFAULT_DISHES.map(cloneDish)
  try {
    return parseMenuJson(raw).dishes
  } catch {
    return DEFAULT_DISHES.map(cloneDish)
  }
}

/** Devuelve false si el navegador no tiene espacio (p. ej. demasiadas fotos pesadas). */
export function saveDishes(dishes: Dish[]): boolean {
  return safeSet(MENU_KEY, JSON.stringify(dishes))
}

export function loadSettings(): SceneSettings {
  const raw = safeGet(SETTINGS_KEY)
  const prefersEco =
    typeof window !== 'undefined' &&
    (window.matchMedia?.('(max-width: 640px)').matches || (navigator.hardwareConcurrency ?? 8) <= 4)
  const base: SceneSettings = { ...DEFAULT_SETTINGS, quality: prefersEco ? 'ECO' : 'ULTRA' }
  if (!raw) return base
  try {
    return sanitizeSettings({ ...base, ...JSON.parse(raw) })
  } catch {
    return base
  }
}

export function sanitizeSettings(s: Partial<SceneSettings>): SceneSettings {
  const clamp = (v: unknown, lo: number, hi: number, def: number) =>
    typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : def
  return {
    hotspots: typeof s.hotspots === 'boolean' ? s.hotspots : DEFAULT_SETTINGS.hotspots,
    autoRotate: typeof s.autoRotate === 'boolean' ? s.autoRotate : DEFAULT_SETTINGS.autoRotate,
    quality: s.quality === 'ECO' ? 'ECO' : 'ULTRA',
    keyLight: clamp(s.keyLight, 0.4, 1.6, 1),
    ambience: clamp(s.ambience, 0.4, 1.6, 1),
    particles: clamp(s.particles, 0, 1.5, 1),
  }
}

export function saveSettings(s: SceneSettings) {
  safeSet(SETTINGS_KEY, JSON.stringify(s))
}
