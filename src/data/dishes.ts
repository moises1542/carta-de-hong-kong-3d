/* ──────────────────────────────────────────────────────────────────────────
 *  BRASA & SAL — Modelo de datos de la carta
 *  Tipos, carta por defecto, validación de esquema y persistencia local.
 * ────────────────────────────────────────────────────────────────────────── */

export const CATEGORIES = ['SIGNATURE', 'SEAFOOD', 'FIRE & GRILL', 'DESSERT / DRINK'] as const
export type Category = (typeof CATEGORIES)[number]

export const BADGES = ['CHEF PICK', 'SEASONAL', 'LIMITED', 'NINGUNO'] as const
export type Badge = (typeof BADGES)[number]

/** Presentación 3D procedural que usa cada plato. */
export const FORMS = ['lomo', 'causa', 'tacacho', 'aji', 'pulpo', 'pescado', 'corte', 'postre', 'coctel', 'foto'] as const
export type DishForm = (typeof FORMS)[number]

export const FORM_LABELS: Record<DishForm, string> = {
  lomo: 'LOMO SALTADO 3D',
  causa: 'CAUSA LIMEÑA 3D',
  tacacho: 'TACACHO CON CECINA 3D',
  aji: 'AJÍ DE GALLINA 3D',
  foto: 'FOTOGRAFÍA EN CARTELA (SIN 3D)',
  pulpo: 'TENTÁCULO A LA BRASA',
  pescado: 'CORTE MARINO / TIRADITO',
  corte: 'CORTE A LA PARRILLA',
  postre: 'POSTRE ESCULTÓRICO',
  coctel: 'CÓCTEL / BEBIDA',
}

export const DEFAULT_FORM_BY_CATEGORY: Record<Category, DishForm> = {
  SIGNATURE: 'pulpo',
  SEAFOOD: 'pescado',
  'FIRE & GRILL': 'corte',
  'DESSERT / DRINK': 'postre',
}

export interface Dish {
  id: string
  name: string
  subtitle: string
  category: Category
  form: DishForm
  primary: string
  secondary: string
  time: string
  profile: string
  price: string
  ingredients: string[]
  badge: Badge
  pairing: string
  /** foto del plato: ruta en /public, URL https o data URL subida desde MANAGE */
  image: string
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

export const DEFAULT_DISHES: Dish[] = [
  {
    id: 'pulpo-al-carbon',
    name: 'PULPO AL CARBÓN',
    subtitle: 'Cocción lenta sobre brasa de encina, emulsión cítrica y sal en escamas.',
    category: 'SIGNATURE',
    form: 'pulpo',
    primary: '#E63946',
    secondary: '#F4A261',
    time: '18 MIN',
    profile: 'AHUMADO • CÍTRICO • UMAMI',
    price: 'S/ 68',
    ingredients: ['Pulpo de roca', 'Ají panca suave', 'Emulsión cítrica', 'Aceite ahumado', 'Sal en escamas'],
    badge: 'CHEF PICK',
    pairing: 'Albariño fresco o sour de maracuyá y ají',
    image: '',
  },
  {
    id: 'lomo-saltado',
    name: 'LOMO SALTADO',
    subtitle: 'Lomo fino salteado al wok con cebolla morada, tomate y sillao, con papas fritas y arroz.',
    category: 'FIRE & GRILL',
    form: 'lomo',
    primary: '#D62828',
    secondary: '#F77F00',
    time: '15 MIN',
    profile: 'AHUMADO • SALADO • UMAMI',
    price: 'S/ 62',
    ingredients: ['Lomo fino', 'Cebolla morada', 'Tomate', 'Sillao', 'Papas fritas', 'Arroz'],
    badge: 'CHEF PICK',
    pairing: 'Chicha morada o un tinto joven',
    image: 'dishes/lomo-saltado.jpg',
  },
  {
    id: 'corvina-citrica',
    name: 'CORVINA CÍTRICA',
    subtitle: 'Corte fresco de temporada, leche de tigre ahumada y aceite de hierbas.',
    category: 'SEAFOOD',
    form: 'pescado',
    primary: '#00B4D8',
    secondary: '#2A9D8F',
    time: '12 MIN',
    profile: 'CÍTRICO • FRESCO • HERBAL',
    price: 'S/ 58',
    ingredients: ['Corvina del día', 'Leche de tigre ahumada', 'Aceite de hierbas', 'Cebolla encurtida', 'Choclo tierno'],
    badge: 'SEASONAL',
    pairing: 'Sauvignon blanc o gin tonic de hierbas',
    image: '',
  },
  {
    id: 'causa-limena',
    name: 'CAUSA LIMEÑA',
    subtitle: 'Papa amarilla prensada con ají amarillo y limón, relleno cremoso, huevo, tomate y aceituna de botija.',
    category: 'SIGNATURE',
    form: 'causa',
    primary: '#F2B705',
    secondary: '#E63946',
    time: '10 MIN',
    profile: 'CÍTRICO • CREMOSO • FRESCO',
    price: 'S/ 34',
    ingredients: ['Papa amarilla', 'Ají amarillo', 'Limón', 'Huevo', 'Tomate', 'Aceituna de botija'],
    badge: 'SEASONAL',
    pairing: 'Pisco sour clásico',
    image: 'dishes/causa-limena.png',
  },
  {
    id: 'entrana-de-autor',
    name: 'ENTRAÑA DE AUTOR',
    subtitle: 'Sellado intenso a la parrilla, reducción de vino tinto y puré rústico.',
    category: 'FIRE & GRILL',
    form: 'corte',
    primary: '#E76F51',
    secondary: '#E9C46A',
    time: '24 MIN',
    profile: 'AHUMADO • INTENSO • TERROSO',
    price: 'S/ 79',
    ingredients: ['Entraña madurada', 'Reducción de vino tinto', 'Puré rústico', 'Chimichurri de hierbas', 'Sal de Maras'],
    badge: 'CHEF PICK',
    pairing: 'Malbec de altura o Negroni ahumado',
    image: '',
  },
  {
    id: 'tacacho-con-cecina',
    name: 'TACACHO CON CECINA',
    subtitle: 'Plátano verde asado y majado, cecina a la parrilla, sarza criolla y ají charapita.',
    category: 'FIRE & GRILL',
    form: 'tacacho',
    primary: '#B5532A',
    secondary: '#F4A300',
    time: '20 MIN',
    profile: 'AHUMADO • SALADO • PICANTE',
    price: 'S/ 58',
    ingredients: ['Plátano verde', 'Cecina ahumada', 'Sarza criolla', 'Ají charapita'],
    badge: 'NINGUNO',
    pairing: 'Refresco de camu camu o cerveza artesanal',
    image: 'dishes/tacacho-con-cecina.jpg',
  },
  {
    id: 'aji-de-gallina',
    name: 'AJÍ DE GALLINA',
    subtitle: 'Gallina deshilachada en crema de ají amarillo, pecanas y queso, con papa, arroz, huevo y aceituna.',
    category: 'SIGNATURE',
    form: 'aji',
    primary: '#E8A317',
    secondary: '#C1443A',
    time: '14 MIN',
    profile: 'CREMOSO • SUAVE • ESPECIADO',
    price: 'S/ 48',
    ingredients: ['Gallina', 'Ají amarillo', 'Pecanas', 'Queso fresco', 'Papa amarilla', 'Arroz'],
    badge: 'CHEF PICK',
    pairing: 'Chicha morada o vino blanco semiseco',
    image: 'dishes/aji-de-gallina.jpg',
  },
  {
    id: 'cacao-y-humo',
    name: 'CACAO & HUMO',
    subtitle: 'Cierre dulce con chocolate amargo 70%, sal marina y toque ahumado.',
    category: 'DESSERT / DRINK',
    form: 'postre',
    primary: '#9B2226',
    secondary: '#CA6702',
    time: '10 MIN',
    profile: 'AMARGO • SALINO • AHUMADO',
    price: 'S/ 32',
    ingredients: ['Chocolate amargo 70%', 'Sal marina', 'Caramelo ahumado', 'Crumble de cacao', 'Pan de oro'],
    badge: 'LIMITED',
    pairing: 'Oporto tawny o espresso martini',
    image: '',
  },
]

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

export function emptyDish(): Dish {
  return {
    id: '',
    name: '',
    subtitle: '',
    category: 'SIGNATURE',
    form: 'pulpo',
    primary: '#E63946',
    secondary: '#F4A261',
    time: '15 MIN',
    profile: 'AHUMADO • CÍTRICO • UMAMI',
    price: 'S/ 60',
    ingredients: [],
    badge: 'NINGUNO',
    pairing: '',
    image: '',
  }
}

const IMAGE_RE = /^(data:image\/(png|jpe?g|webp|gif|avif);base64,|https?:\/\/|\/|\.\/|dishes\/)/i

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
  if (str(d.name).length < 3) e.name = 'El nombre necesita al menos 3 caracteres.'
  else if (str(d.name).length > 42) e.name = 'Máximo 42 caracteres.'
  if (str(d.subtitle).length < 8) e.subtitle = 'Describe el plato en al menos 8 caracteres.'
  else if (str(d.subtitle).length > 160) e.subtitle = 'Máximo 160 caracteres.'
  if (!CATEGORIES.includes(d.category as Category)) e.category = 'Categoría no válida.'
  if (!FORMS.includes(d.form as DishForm)) e.form = 'Presentación 3D no válida.'
  if (!HEX_RE.test(str(d.primary))) e.primary = 'Usa un color hex de 6 dígitos (#RRGGBB).'
  if (!HEX_RE.test(str(d.secondary))) e.secondary = 'Usa un color hex de 6 dígitos (#RRGGBB).'
  if (!str(d.time)) e.time = 'Indica el tiempo de preparación.'
  if (!str(d.profile)) e.profile = 'Indica el perfil de sabor.'
  if (!str(d.price)) e.price = 'Indica el precio.'
  if (!Array.isArray(d.ingredients) || d.ingredients.filter((i) => str(i)).length === 0)
    e.ingredients = 'Agrega al menos un ingrediente clave.'
  if (!BADGES.includes(d.badge as Badge)) e.badge = 'Badge no válido.'
  const img = str(d.image)
  if (img && !IMAGE_RE.test(img)) e.image = 'Usa una imagen subida o una URL que empiece por https://'
  else if (d.form === 'foto' && !img) e.image = 'La presentación fotográfica necesita una foto.'
  return e
}

/** Normaliza un objeto desconocido (p. ej. JSON importado) a un Dish válido o null. */
export function coerceDish(raw: unknown): Dish | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Record<string, unknown>
  const category = (CATEGORIES as readonly string[]).includes(String(r.category))
    ? (r.category as Category)
    : 'SIGNATURE'
  const d: Dish = {
    id: typeof r.id === 'string' ? r.id : '',
    name: String(r.name ?? '').trim().toUpperCase(),
    subtitle: String(r.subtitle ?? '').trim(),
    category,
    form: (FORMS as readonly string[]).includes(String(r.form))
      ? (r.form as DishForm)
      : DEFAULT_FORM_BY_CATEGORY[category],
    primary: String(r.primary ?? '').trim(),
    secondary: String(r.secondary ?? '').trim(),
    time: String(r.time ?? '').trim(),
    profile: String(r.profile ?? '').trim(),
    price: String(r.price ?? '').trim(),
    ingredients: Array.isArray(r.ingredients)
      ? r.ingredients.map((i) => String(i).trim()).filter(Boolean)
      : String(r.ingredients ?? '')
          .split(',')
          .map((i) => i.trim())
          .filter(Boolean),
    badge: (BADGES as readonly string[]).includes(String(r.badge)) ? (r.badge as Badge) : 'NINGUNO',
    pairing: String(r.pairing ?? '').trim(),
    image: typeof r.image === 'string' ? r.image.trim() : '',
  }
  return Object.keys(validateDish(d)).length === 0 ? d : null
}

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
  return JSON.stringify(
    {
      brand: 'BRASA & SAL',
      version: 1,
      exportedAt: new Date().toISOString(),
      settings,
      dishes,
    },
    null,
    2,
  )
}

/* ──────────────────────────── Persistencia local ──────────────────────────── */

const MENU_KEY = 'brasa-sal:menu:v2'
const SETTINGS_KEY = 'brasa-sal:settings:v1'

function safeGet(key: string): string | null {
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}
function safeSet(key: string, value: string): boolean {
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
  if (!raw) return DEFAULT_DISHES.map((d) => ({ ...d, ingredients: [...d.ingredients] }))
  try {
    const { dishes } = parseMenuJson(raw)
    return dishes
  } catch {
    return DEFAULT_DISHES.map((d) => ({ ...d, ingredients: [...d.ingredients] }))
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
