/* ──────────────────────────────────────────────────────────────────────────
 *  Coreografía por sección: cámara, objetivo, posición del conjunto 3D,
 *  apertura del carrusel, intensidad cromática del fondo, etc.
 *
 *  `sampleChoreography(stage, aspect)`:
 *   · cámara / modelo → smootherstep entre keyframes (pausa en cada parada)
 *   · elementos "con estado" (cartela, anillo, abanico de platos, palabra 3D)
 *     → ventanas abruptas: salen pronto (primer 28% del tramo) y entran tarde
 *     (a partir del 62%), para que a mitad de transición no haya nada a medias
 *   · color del fondo → baja en el punto medio de cada tramo
 * ────────────────────────────────────────────────────────────────────────── */

export type V3 = [number, number, number]

export interface Keyframe {
  cam: V3
  target: V3
  model: V3
  /** rotación Y extra del conjunto (rad) */
  turn: number
  /** 1 → el plato gira lentamente sobre sí mismo mientras la escena está en reposo */
  spin: number
  /** 0 → solo el plato activo · 1 → formación/carrusel completo */
  spread: number
  /** intensidad del color del plato en el shader de fondo */
  flood: number
  /** palabra monumental 3D detrás del plato ("FUEGO,") */
  backText: number
  /** visibilidad de la cartela del pedestal */
  label: number
  /** brillo del anillo de luz del pedestal */
  ring: number
  /** solo en vertical (móvil): cuánto sube (+) o baja (−) el plato en el encuadre */
  lift: number
  /** solo en vertical: cuánto del pedestal (cartela + anillo) se conserva; el texto ocupa esa zona */
  pedestalPortrait: number
}

export const KEYFRAMES: Keyframe[] = [
  // 01 — FUEGO, TIEMPO Y ORIGEN · plano medio frontal
  { cam: [0, 0.25, 5.5], target: [0, -0.15, 0], model: [0, 0.05, 0], turn: 0, spin: 0, spread: 0, flood: 0.42, backText: 1, label: 0, ring: 0.22, lift: 0, pedestalPortrait: 0.3 },
  // 02 — LA CARTA EN 3D · se aleja y sube; el conjunto se desplaza para dejar sitio a la ficha
  { cam: [0, 0.6, 7.2], target: [0, -0.5, 0], model: [0.3, -0.38, 0], turn: 0, spin: 0, spread: 1, flood: 0.3, backText: 0, label: 1, ring: 1, lift: 0, pedestalPortrait: 0 },
  // 03 — ANATOMÍA DEL PLATO · zoom-in y desplazamiento lateral
  { cam: [-1.4, 0.95, 4.1], target: [-0.75, 0.06, 0], model: [0, 0, 0], turn: 0.55, spin: 0, spread: 0, flood: 0.7, backText: 0, label: 0, ring: 0, lift: 0.3, pedestalPortrait: 0 },
  // 04 — ESTÁNDAR DE COCINA · contrapicado, modelo a la derecha
  { cam: [0, -0.75, 6.2], target: [0.35, 0.4, 0], model: [1.5, 0.15, 0], turn: -0.6, spin: 0, spread: 0, flood: 0.42, backText: 0, label: 0, ring: 0, lift: 0.95, pedestalPortrait: 0 },
  // 05 — MESA PRIVADA · simétrico panorámico, el plato gira en cámara lenta
  { cam: [0, 0.55, 8.6], target: [0, 0.42, 0], model: [0, -0.8, 0], turn: 0, spin: 1, spread: 0, flood: 0.35, backText: 0, label: 1, ring: 0.7, lift: -0.5, pedestalPortrait: 1 },
  // 06 — PREGUNTAS FRECUENTES · la hoja cubre la escena; el conjunto queda quieto debajo
  { cam: [0, 0.8, 9], target: [0, 0.42, 0], model: [0, -0.8, 0], turn: 0, spin: 0, spread: 0, flood: 0.2, backText: 0, label: 1, ring: 0.7, lift: -0.5, pedestalPortrait: 1 },
]

const smoother = (t: number) => t * t * t * (t * (t * 6 - 15) + 10)
const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const mix3 = (a: V3, b: V3, t: number, out: V3) => {
  out[0] = mix(a[0], b[0], t)
  out[1] = mix(a[1], b[1], t)
  out[2] = mix(a[2], b[2], t)
  return out
}
/** Sale pronto / entra tarde: nunca queda a medias en el centro del tramo. */
const gate = (a: number, b: number, p: number) =>
  b >= a ? mix(a, b, smoothstep(0.62, 0.86, p)) : mix(a, b, smoothstep(0.06, 0.28, p))

const result: Keyframe = { ...KEYFRAMES[0], cam: [0, 0, 0], target: [0, 0, 0], model: [0, 0, 0] }

/**
 * @param stage  0 → 5 continuo
 * @param aspect ancho/alto del viewport (adapta encuadres en móvil)
 */
export function sampleChoreography(stage: number, aspect: number): Keyframe {
  const s = Math.min(KEYFRAMES.length - 1, Math.max(0, stage))
  const i = Math.min(KEYFRAMES.length - 2, Math.floor(s))
  const p = s - i
  const t = smoother(p)
  const a = KEYFRAMES[i]
  const b = KEYFRAMES[i + 1]
  mix3(a.cam, b.cam, t, result.cam)
  mix3(a.target, b.target, t, result.target)
  mix3(a.model, b.model, t, result.model)
  result.turn = mix(a.turn, b.turn, t)
  result.lift = mix(a.lift, b.lift, t)
  result.spin = p < 0.08 ? a.spin : p > 0.92 ? b.spin : 0
  result.spread = gate(a.spread, b.spread, p)
  // la palabra del hero acompaña al texto HTML: sale con él (0.18–0.36) y vuelve con él
  result.backText = b.backText >= a.backText ? mix(a.backText, b.backText, smoothstep(0.64, 0.82, p)) : mix(a.backText, b.backText, smoothstep(0.18, 0.36, p))
  result.label = gate(a.label, b.label, p)
  result.ring = gate(a.ring, b.ring, p)
  result.pedestalPortrait = gate(a.pedestalPortrait, b.pedestalPortrait, p)
  // el color baja a mitad de tramo: sin "losas" de color durante el viaje
  result.flood = mix(a.flood, b.flood, t) * (1 - 0.45 * Math.sin(Math.PI * p))

  // Adaptación responsive: en retrato se centra el modelo y se aleja la cámara
  if (aspect < 1.25) {
    const k = Math.min(1, (1.25 - aspect) / 0.7) // 0 en tablet horizontal → 1 en móvil
    const zMul = 1 + k * 0.75
    result.cam[2] *= zMul
    result.cam[0] *= 1 - k * 0.7
    result.target[0] *= 1 - k
    result.model[0] *= 1 - k * 0.85
    result.model[1] += k * 0.35
    result.target[1] -= k * (0.1 + result.lift)
    // en vertical el texto ocupa la zona del pedestal (salvo en Mesa privada)
    const keep = mix(1, result.pedestalPortrait, Math.min(1, k * 1.7))
    result.label *= keep
    result.ring *= keep
  } else if (aspect > 1.7) {
    // pantallas muy apaisadas y bajas: un poco más de aire alrededor del plato
    const k = Math.min(1, (aspect - 1.7) / 0.7)
    result.cam[2] *= 1 + k * 0.1
  }
  return result
}
