import { useEffect } from 'react'
import Lenis from 'lenis'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { runtime, SECTION_COUNT } from '../state/runtime'
import { getState, setState, subscribe } from '../state/store'

gsap.registerPlugin(ScrollTrigger)

/** Última sección con capa fija (0–4). La 5 (FAQ) es una hoja en flujo normal. */
const LAST_PINNED = SECTION_COUNT - 2
/** Una capa entra cuando el scroll está a menos de ENTER de su parada y sale al pasar EXIT. */
const ENTER = 0.3
const EXIT = 0.38
/** Fracción de sección que hay que recorrer para que el ajuste continúe a la siguiente parada. */
const SNAP_THRESHOLD = 0.14

const easeOutQuart = (t: number) => 1 - Math.pow(1 - t, 4)

/**
 * Motor de scroll: Lenis (smoothWheel, lerp 0.08) sincronizado con
 * gsap.ticker + ScrollTrigger.update(). Calcula:
 *  - progreso global 0 → 1 (barra superior)
 *  - etapa continua 0 → 5 entre secciones (coreografía de cámara)
 *  - velocidad de scroll (partículas e inclinación dinámica)
 *  - capa de sección activa (las secciones 1–5 son escenas fijas)
 * y asienta el scroll en la parada más cercana para no quedar nunca a medias.
 */
export function useSmoothScroll() {
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const lenis = new Lenis({
      smoothWheel: !reduced,
      lerp: 0.08,
      wheelMultiplier: 0.95,
      touchMultiplier: 1.4,
    })
    runtime.lenis = lenis

    let tops: number[] = []
    const measure = () => {
      tops = []
      for (let i = 0; i < SECTION_COUNT; i++) {
        const el = document.getElementById(`section-${i + 1}`)
        tops.push(el ? el.getBoundingClientRect().top + window.scrollY : i * window.innerHeight)
      }
    }
    measure()

    const progressBar = document.getElementById('scroll-progress')
    let locked = false
    let touching = false
    let idleTimer = 0

    /** posición de scroll → etapa continua 0 → 5 */
    const stageAt = (y: number) => {
      for (let i = 0; i < SECTION_COUNT - 1; i++) {
        if (y < tops[i + 1]) {
          const span = Math.max(1, tops[i + 1] - tops[i])
          return i + Math.min(1, Math.max(0, (y - tops[i]) / span))
        }
      }
      return SECTION_COUNT - 1
    }

    /* ── etapa, progreso y capa activa ── */
    const update = (l: Lenis) => {
      const y = l.scroll
      runtime.scroll.progress = l.limit > 0 ? Math.min(1, Math.max(0, y / l.limit)) : 0
      runtime.scroll.velocity = l.velocity

      const stage = stageAt(y)
      runtime.scroll.stage = stage
      // sentido del último movimiento real (para táctil, barra de scroll y teclado)
      if (l.direction === 1 || l.direction === -1) lastDir = l.direction
      if (progressBar) progressBar.style.transform = `scaleX(${runtime.scroll.progress})`

      const s = getState()
      const nearest = Math.round(stage)
      const dist = Math.abs(stage - nearest)
      let layer = -1
      if (nearest <= LAST_PINNED && (dist < ENTER || (s.activeLayer === nearest && dist < EXIT))) layer = nearest
      const section = Math.min(SECTION_COUNT - 1, Math.floor(stage + 0.5))
      // la hoja de preguntas alcanza la barra superior → barra sólida (nada pasa "por debajo" a la vista)
      const navSolid = y >= tops[SECTION_COUNT - 1] - 76
      if (layer !== s.activeLayer || section !== s.section || navSolid !== s.navSolid) {
        const dir = l.direction === -1 ? -1 : l.direction === 1 ? 1 : s.scrollDir
        setState({ activeLayer: layer, section, scrollDir: dir, navSolid, ...(layer !== 3 && s.flatLight ? { flatLight: false } : {}) })
      }
      ScrollTrigger.update()
    }

    /* ── asentado en una parada (solo escenas fijas) ──
     * Regla, según el SENTIDO del movimiento y sin estado previo:
     *   · bajando: si ya se recorrió ≥ 14 % del tramo actual → siguiente parada; si no → la de arriba
     *   · subiendo: lo mismo en espejo
     * Así un toque extra de rueda mientras la página se asienta nunca la hace retroceder. */
    const goTo = (index: number, duration = 1) => {
      lenis.scrollTo(tops[index], reduced ? { immediate: true } : { duration, easing: easeOutQuart })
    }
    const pickStop = (stage: number, dir: number) => {
      const lo = Math.floor(stage)
      const frac = stage - lo
      if (frac < 0.03) return lo
      if (frac > 0.97) return lo + 1
      if (dir > 0) return frac >= SNAP_THRESHOLD ? lo + 1 : lo
      if (dir < 0) return 1 - frac >= SNAP_THRESHOLD ? lo : lo + 1
      return frac >= 0.5 ? lo + 1 : lo
    }
    let lastDir = 1
    /**
     * @param ahead true → se llama en cuanto la rueda se detiene y decide con el destino al que
     *              Lenis ya se dirige: el paso a la siguiente escena es un solo movimiento
     */
    const settle = (ahead = false) => {
      if ((window as unknown as { __BRASA_NO_SNAP__?: boolean }).__BRASA_NO_SNAP__ || locked || touching) return
      // El reposo se decide por el estado de Lenis, no por el ritmo de los eventos de scroll:
      // en equipos lentos (pocos FPS) los eventos llegan espaciados y la inercia aún no ha terminado.
      if (!ahead && lenis.isScrolling) {
        scheduleSettle()
        return
      }
      const y = ahead ? Math.max(lenis.targetScroll, 0) : lenis.scroll
      if (y >= tops[SECTION_COUNT - 1] - 1) return // dentro de la hoja FAQ: scroll libre
      const stage = stageAt(y)
      const target = Math.min(SECTION_COUNT - 1, Math.max(0, pickStop(stage, lastDir)))
      const here = runtime.scroll.stage
      if (ahead) {
        // decisión anticipada: solo para CONTINUAR en el sentido del gesto. Volver a la parada de
        // origen espera al reposo real, así varios toques lentos de rueda se siguen acumulando.
        const forward = lastDir > 0 ? target > here + 0.03 : target < here - 0.03
        if (!forward) return
      } else if (Math.abs(lenis.scroll - tops[target]) < 1) return // ya está exactamente en la parada
      goTo(target, Math.max(0.35, 0.75 + Math.abs(here - target) * 0.55 - (Math.abs(here - target) < 0.05 ? 0.4 : 0)))
    }
    function scheduleSettle() {
      window.clearTimeout(idleTimer)
      idleTimer = window.setTimeout(() => settle(false), 140)
    }
    // rueda / trackpad: en cuanto el usuario deja de girar, se decide la parada sin esperar
    // a que termine la inercia del scroll suave
    let wheelTimer = 0
    const onWheel = (e: WheelEvent) => {
      if (e.deltaY !== 0) lastDir = e.deltaY > 0 ? 1 : -1
      window.clearTimeout(wheelTimer)
      wheelTimer = window.setTimeout(() => settle(true), 110)
    }
    window.addEventListener('wheel', onWheel, { passive: true })

    const onScroll = (l: Lenis) => {
      update(l)
      scheduleSettle()
    }
    lenis.on('scroll', onScroll)

    const tick = (time: number) => lenis.raf(time * 1000)
    gsap.ticker.add(tick)
    gsap.ticker.lagSmoothing(0)

    // decaimiento de la velocidad cuando el usuario deja de hacer scroll
    const decay = () => {
      if (lenis.isScrolling) return
      runtime.scroll.velocity *= 0.9
      // red de seguridad: si el navegador saltó de posición sin pasar por Lenis
      // (búsqueda en página, barra de scroll, restauración), se re-sincroniza
      if (Math.abs(window.scrollY - lenis.scroll) > 3) lenis.scrollTo(window.scrollY, { immediate: true, force: true })
    }
    gsap.ticker.add(decay)

    /* ── teclado: cada pulsación avanza una escena ── */
    const onKey = (e: KeyboardEvent) => {
      if (locked || e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return
      const t = e.target as HTMLElement | null
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return
      // en un botón o enlace, la barra espaciadora lo activa: no se usa para navegar
      if (e.key === ' ' && t && /^(BUTTON|A)$/.test(t.tagName)) return
      const down = e.key === 'ArrowDown' || e.key === 'PageDown' || (e.key === ' ' && !e.shiftKey)
      const up = e.key === 'ArrowUp' || e.key === 'PageUp' || (e.key === ' ' && e.shiftKey)
      if (!down && !up && e.key !== 'Home') return
      if (lenis.scroll > tops[SECTION_COUNT - 1] + 2) return // hoja FAQ: comportamiento nativo
      const current = Math.round(runtime.scroll.stage)
      const target = e.key === 'Home' ? 0 : Math.min(SECTION_COUNT - 1, Math.max(0, current + (down ? 1 : -1)))
      if (target === current && Math.abs(runtime.scroll.stage - current) < 0.02) return
      e.preventDefault()
      goTo(target, 1.1)
    }
    window.addEventListener('keydown', onKey)

    /* ── táctil: no asentar mientras el dedo sigue en pantalla ── */
    const onTouchStart = () => {
      touching = true
    }
    const onTouchEnd = () => {
      touching = false
      scheduleSettle()
    }
    window.addEventListener('touchstart', onTouchStart, { passive: true })
    window.addEventListener('touchend', onTouchEnd, { passive: true })
    window.addEventListener('touchcancel', onTouchEnd, { passive: true })

    const onRefresh = () => {
      measure()
      update(lenis)
    }
    ScrollTrigger.addEventListener('refresh', onRefresh)
    const ro = new ResizeObserver(() => ScrollTrigger.refresh())
    const main = document.getElementById('scroll-root')
    if (main) ro.observe(main)
    const onResize = () => {
      onRefresh()
      scheduleSettle()
    }
    window.addEventListener('resize', onResize)

    // bloquear scroll del documento cuando hay overlays abiertos
    const unsub = subscribe(() => {
      const s = getState()
      const shouldLock = s.menuOpen || s.manageOpen || s.reservationOpen
      if (shouldLock !== locked) {
        locked = shouldLock
        if (locked) lenis.stop()
        else {
          lenis.start()
          scheduleSettle()
        }
        document.documentElement.classList.toggle('is-locked', locked)
      }
    })

    requestAnimationFrame(() => {
      ScrollTrigger.refresh()
      update(lenis)
    })

    return () => {
      unsub()
      ro.disconnect()
      window.clearTimeout(idleTimer)
      window.clearTimeout(wheelTimer)
      window.removeEventListener('wheel', onWheel)
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('touchstart', onTouchStart)
      window.removeEventListener('touchend', onTouchEnd)
      window.removeEventListener('touchcancel', onTouchEnd)
      window.removeEventListener('resize', onResize)
      ScrollTrigger.removeEventListener('refresh', onRefresh)
      gsap.ticker.remove(tick)
      gsap.ticker.remove(decay)
      lenis.destroy()
      runtime.lenis = null
    }
  }, [])
}
