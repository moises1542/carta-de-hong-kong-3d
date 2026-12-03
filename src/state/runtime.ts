import { Color } from 'three'
import type Lenis from 'lenis'

/* ──────────────────────────────────────────────────────────────────────────
 *  Estado mutable de alta frecuencia (no reactivo).
 *  Lo escriben Lenis/GSAP/eventos de puntero y lo leen los useFrame de R3F
 *  sin provocar renders de React.
 * ────────────────────────────────────────────────────────────────────────── */

export const SECTION_COUNT = 6

export const runtime = {
  scroll: {
    /** progreso global 0 → 1 */
    progress: 0,
    /** velocidad instantánea de Lenis (px/frame) */
    velocity: 0,
    /** posición continua entre secciones 0 → 5 */
    stage: 0,
  },
  /** puntero normalizado -1 → 1 */
  pointer: { x: 0, y: 0 },
  /** inspección libre arrastrando sobre el modelo */
  drag: { active: false, rotX: 0, rotY: 0 },
  /** colores animados del plato activo (tweeneados por GSAP) */
  colors: {
    primary: new Color('#E63946'),
    secondary: new Color('#F4A261'),
  },
  /** índice que la escena 3D usa (cambia ~80ms después que el color: stagger) */
  sceneActiveIndex: 0,
  /** energía de transición (impulsa partículas al cambiar de plato) */
  kick: 0,
  lenis: null as Lenis | null,
  sectionEls: [] as HTMLElement[],
}

export function scrollToSection(index: number, force = false) {
  const el = document.getElementById(`section-${index + 1}`)
  if (!el) return
  if (runtime.lenis) runtime.lenis.scrollTo(el, { duration: 1.6, force })
  else el.scrollIntoView({ behavior: 'smooth' })
}
