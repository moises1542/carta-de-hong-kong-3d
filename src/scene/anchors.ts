import type { DishForm } from '../data/dishes'
import type { V3 } from './choreography'

/* Puntos de interés por presentación: ORIGEN · TÉCNICA · BALANCE · MARIDAJE */
export const TUMBLER_LLANO: V3 = [0.66, 0.142, -0.62]
export const TUMBLER_HONDO: V3 = [0.74, 0.345, -0.76]
export const TUMBLER_RECT: V3 = [0.9, 0.03, -0.42]
const up = (p: V3, dy: number): V3 => [p[0], p[1] + dy, p[2]]

/** Cartela fotográfica: tamaño, inclinación (compensa la inclinación base del plato) y altura. */
export const PHOTO_CARD = { width: 2.0, height: 1.25, tiltX: -0.5, lift: 0.22 }

/** Punto sobre la cara de la foto (coordenadas locales de la cartela) → espacio del plato. */
const onCard = (x: number, y: number): V3 => {
  const z = 0.09
  const c = Math.cos(PHOTO_CARD.tiltX)
  const s = Math.sin(PHOTO_CARD.tiltX)
  return [x, y * c - z * s + PHOTO_CARD.lift, y * s + z * c]
}

const PLATO: V3[] = [[0.12, 0.26, 0.04], [-0.4, 0.3, -0.22], [-0.28, 0.18, 0.42], up(TUMBLER_LLANO, 0.46)]
const BEBIDA: V3[] = [[0.0, 1.02, 0.0], [0.0, 0.6, 0.24], [-0.19, 0.95, 0.08], [0.38, 0.1, 0.28]]

export const HOTSPOT_ANCHORS: Record<DishForm, V3[]> = {
  lomo: [[-0.36, 0.42, -0.1], [0.22, 0.46, 0.05], [0.5, 0.2, 0.42], up(TUMBLER_LLANO, 0.46)],
  causa: [[0.0, 0.17, 0.47], [0.0, 0.8, -0.02], [0.34, 0.32, 0.3], up(TUMBLER_HONDO, 0.46)],
  tacacho: [[-0.68, 0.6, 0.12], [0.1, 0.26, -0.24], [0.1, 0.3, 0.33], up(TUMBLER_RECT, 0.46)],
  aji: [[0.12, 0.4, -0.34], [0.28, 0.34, 0.06], [0.47, 0.38, 0.27], up(TUMBLER_HONDO, 0.46)],
  foto: [onCard(-0.55, 0.26), onCard(0.1, 0.18), onCard(0.58, -0.2), onCard(-0.26, -0.4)],
  pulpo: [[-0.42, 0.34, 0.28], [0.12, 0.47, -0.06], [0.56, 0.24, 0.4], up(TUMBLER_LLANO, 0.46)],
  pescado: [[-0.28, 0.24, 0.18], [0.22, 0.25, -0.2], [0.46, 0.16, 0.3], up(TUMBLER_HONDO, 0.46)],
  corte: [[0.4, 0.28, -0.3], [-0.2, 0.4, 0.06], [0.08, 0.14, 0.52], up(TUMBLER_LLANO, 0.46)],
  postre: [[0.44, 0.28, 0.2], [-0.12, 0.56, 0.02], [-0.46, 0.14, 0.38], up(TUMBLER_LLANO, 0.46)],
  coctel: [[0.22, 0.86, 0.12], [0.0, 0.74, 0.18], [-0.34, 0.62, 0.1], [0.0, 0.12, 0.5]],
  saltado: PLATO,
  tallarin: [[0.0, 0.34, 0.0], [0.1, 0.3, 0.2], [-0.3, 0.22, 0.2], up(TUMBLER_LLANO, 0.46)],
  arroz: [[0.0, 0.44, 0.0], [0.25, 0.34, 0.25], [0.6, 0.2, 0.36], up(TUMBLER_LLANO, 0.46)],
  guiso: [[0.12, 0.26, 0.06], [0.3, 0.16, 0.3], [-0.42, 0.3, -0.16], up(TUMBLER_HONDO, 0.46)],
  bistec: PLATO,
  apanado: PLATO,
  filete: PLATO,
  pescadoFrito: [[0.25, 0.22, 0.08], [-0.2, 0.22, 0.0], [-0.4, 0.2, 0.4], up(TUMBLER_LLANO, 0.46)],
  ceviche: [[0.04, 0.36, 0.02], [0.46, 0.22, 0.24], [-0.4, 0.2, 0.36], up(TUMBLER_HONDO, 0.46)],
  jalea: [[0.05, 0.34, 0.0], [-0.46, 0.16, 0.3], [0.5, 0.16, 0.32], up(TUMBLER_LLANO, 0.46)],
  chicharron: [[0.1, 0.3, 0.0], [-0.44, 0.16, 0.28], [0.52, 0.16, 0.36], up(TUMBLER_LLANO, 0.46)],
  combo: [[-0.62, 0.22, 0.32], [0.62, 0.22, 0.32], [0.0, 0.22, -0.44], [0.0, 0.08, 0.9]],
  olivo: [[0.36, 0.14, 0.0], [0.0, 0.14, 0.0], [0.1, 0.16, -0.08], up(TUMBLER_LLANO, 0.46)],
  sopa: [[0.0, 0.42, 0.0], [0.12, 0.44, -0.08], [0.5, 0.42, 0.2], [0.8, 0.6, -0.62]],
  cazuela: [[0.05, 0.38, -0.05], [-0.3, 0.38, 0.25], [1.0, 0.32, 0.0], [0.95, 0.44, -0.75]],
  huancaina: [[0.0, 0.26, 0.0], [-0.12, 0.28, 0.08], [0.02, 0.3, 0.02], up(TUMBLER_LLANO, 0.46)],
  croqueta: [[0.12, 0.26, 0.02], [0.25, 0.2, 0.42], [-0.42, 0.3, -0.12], up(TUMBLER_LLANO, 0.46)],
  ensalada: [[0.0, 0.32, 0.0], [0.2, 0.3, 0.1], [0.42, 0.2, 0.3], up(TUMBLER_HONDO, 0.46)],
  tortilla: [[0.0, 0.2, 0.0], [0.2, 0.2, 0.1], [-0.4, 0.3, -0.22], up(TUMBLER_LLANO, 0.46)],
  torreja: [[0.0, 0.2, -0.12], [0.28, 0.2, 0.1], [-0.45, 0.2, -0.22], up(TUMBLER_LLANO, 0.46)],
  tamal: [[0.05, 0.24, 0.0], [0.3, 0.1, 0.1], [0.45, 0.2, 0.4], up(TUMBLER_LLANO, 0.46)],
  sandwich: [[0.0, 0.4, -0.1], [0.05, 0.2, 0.15], [0.2, 0.18, 0.0], [-0.4, 0.12, 0.2]],
  jugo: BEBIDA,
  taza: [[0.0, 0.46, 0.0], [0.38, 0.3, 0.0], [-0.32, 0.12, 0.24], [0.0, 0.06, 0.48]],
  jarra: [[-0.18, 1.06, 0.0], [-0.18, 0.6, 0.3], [0.45, 0.55, 0.18], [0.0, 0.04, 0.7]],
  botella: [[-0.2, 1.2, 0.0], [-0.2, 0.4, 0.18], [0.36, 0.6, 0.18], [0.0, 0.04, 0.7]],
  copa: [[0.0, 0.99, 0.0], [0.0, 0.7, 0.24], [0.0, 0.3, 0.05], [0.0, 0.02, 0.5]],
  frozen: BEBIDA,
  sour: [[0.0, 0.62, 0.0], [0.0, 0.4, 0.22], [0.38, 0.1, 0.26], [0.0, 0.02, 0.5]],
}

