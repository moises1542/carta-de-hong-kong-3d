/* Especiales y promociones del día (equivalente a data/daily.php + panel de ofertas de Hong Kong). */
import { safeGet, safeSet } from './dishes'

export type OfferType = 'especial' | 'promocion'

export interface Offer {
  id: string
  type: OfferType
  name: string
  description: string
  /** céntimos */
  price: number
  /** fecha de publicación YYYY-MM-DD (hora de Perú); vacío = muestra visible todos los días */
  date: string
  /** plato de la carta que se muestra en 3D al elegir la oferta */
  dishId: string
  image: string
  demo: boolean
}

export const DEFAULT_OFFERS: Offer[] = [
  {
    id: 'especial-arroz-con-mariscos',
    type: 'especial',
    name: 'Arroz con mariscos',
    description: 'Arroz sazonado con una selección de mariscos.',
    price: 4000,
    date: '',
    dishId: 'arroz-con-mariscos',
    image: 'hk/menu/593771c70009f174.webp',
    demo: true,
  },
  {
    id: 'especial-tallarin-saltado-de-pollo',
    type: 'especial',
    name: 'Tallarín saltado de pollo',
    description: 'Tallarines salteados con pollo y verduras.',
    price: 2500,
    date: '',
    dishId: 'tallarin-saltado-de-pollo',
    image: 'hk/tallarin-saltado.webp',
    demo: true,
  },
  {
    id: 'promo-lomo-chicha',
    type: 'promocion',
    name: 'Lomo saltado con chicha morada',
    description: 'Lomo saltado de res y un vaso de chicha morada.',
    price: 3200,
    date: '',
    dishId: 'lomo-saltado-de-res',
    image: 'hk/promo-lomo-chicha.webp',
    demo: true,
  },
  {
    id: 'promo-ceviche-maracuya',
    type: 'promocion',
    name: 'Ceviche mixto con maracuyá',
    description: 'Ceviche mixto personal y un vaso de maracuyá.',
    price: 4500,
    date: '',
    dishId: 'ceviche-mixto',
    image: 'hk/promo-ceviche-maracuya.webp',
    demo: true,
  },
]

/** Fecha de hoy en Lima (YYYY-MM-DD). */
export function limaToday(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)
}

export function limaDateLabel(now = new Date()): string {
  return new Intl.DateTimeFormat('es-PE', { timeZone: 'America/Lima', weekday: 'long', day: 'numeric', month: 'long' }).format(now)
}

/** Milisegundos hasta las 23:59:59 de Lima (las ofertas vencen a esa hora). */
export function msUntilLimaMidnight(now = new Date()): number {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'America/Lima', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' })
    .formatToParts(now)
    .reduce<Record<string, number>>((a, p) => (p.type !== 'literal' ? { ...a, [p.type]: Number(p.value) } : a), {})
  const elapsed = (parts.hour * 3600 + parts.minute * 60 + parts.second) * 1000
  return Math.max(1000, 24 * 3600 * 1000 - elapsed)
}

export const isVisibleToday = (o: Offer, today = limaToday()) => o.date === '' || o.date === today

const KEY = 'hong-kong:ofertas:v1'

export function loadOffers(): Offer[] {
  const raw = safeGet(KEY)
  if (!raw) return DEFAULT_OFFERS.map((o) => ({ ...o }))
  try {
    const list = JSON.parse(raw)
    if (!Array.isArray(list)) throw new Error()
    return list
      .filter((o) => o && typeof o.name === 'string' && typeof o.price === 'number')
      .map((o) => ({
        id: String(o.id),
        type: o.type === 'promocion' ? 'promocion' : 'especial',
        name: String(o.name),
        description: String(o.description ?? ''),
        price: Math.max(0, Math.round(o.price)),
        date: /^\d{4}-\d{2}-\d{2}$/.test(o.date) ? o.date : '',
        dishId: String(o.dishId ?? ''),
        image: String(o.image ?? ''),
        demo: !!o.demo,
      }))
  } catch {
    return DEFAULT_OFFERS.map((o) => ({ ...o }))
  }
}

export function saveOffers(list: Offer[]): boolean {
  return safeSet(KEY, JSON.stringify(list))
}
