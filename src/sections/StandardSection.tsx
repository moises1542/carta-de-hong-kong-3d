import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { StageLayer, useLayerActive } from '../components/StageLayer'
import { setState, useStore } from '../state/store'

const METRICS = [
  { label: 'TRAZABILIDAD DE PRODUCTO', note: 'Origen y lote registrados por proveedor', value: 100 },
  { label: 'FRESCURA DIARIA', note: 'Producto recibido y porcionado cada mañana', value: 96 },
  { label: 'PUNTOS DE COCCIÓN', note: 'Control de temperatura núcleo ±1 °C', value: 94 },
  { label: 'CONSISTENCIA DE SERVICIO', note: 'Pases revisados por el jefe de cocina', value: 98 },
]

/** Métricas: numeral grande + barra fina; se animan cada vez que la escena entra. */
function Metrics() {
  const active = useLayerActive()
  const ref = useRef<HTMLDListElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const bars = el.querySelectorAll<HTMLElement>('[data-bar]')
    const nums = el.querySelectorAll<HTMLElement>('[data-num]')
    if (!active) {
      gsap.killTweensOf(bars)
      gsap.set(bars, { scaleX: 0 })
      return
    }
    const tl = gsap.timeline({ delay: 0.35 })
    bars.forEach((b, i) => {
      tl.fromTo(b, { scaleX: 0 }, { scaleX: Number(b.dataset.bar) / 100, duration: 1.3, ease: 'expo.out' }, i * 0.09)
    })
    nums.forEach((n, i) => {
      const o = { v: 0 }
      tl.to(o, { v: Number(n.dataset.num), duration: 1.3, ease: 'expo.out', onUpdate: () => (n.textContent = String(Math.round(o.v))) }, i * 0.09)
    })
    return () => {
      tl.kill()
    }
  }, [active])

  return (
    <dl ref={ref} className="mt-5 grid grid-cols-2 gap-x-7 gap-y-4 sm:mt-7 sm:gap-x-10 sm:gap-y-6 short:mt-4 short:gap-y-4">
      {METRICS.map((m) => (
        <div key={m.label}>
          <dd className="font-display text-[clamp(1.9rem,min(3.6vw,7.5svh),3.4rem)] font-medium leading-none text-white [font-variant-numeric:lining-nums_tabular-nums]">
            <span data-num={m.value}>{m.value}</span>
            <span className="ml-0.5 text-[0.5em] text-[color:var(--ca)]">%</span>
          </dd>
          <div className="mt-2 h-px overflow-hidden bg-white/15">
            <div
              data-bar={m.value}
              className="h-full origin-[left_center]"
              style={{ background: 'var(--ca)', transform: 'scaleX(0)' }}
            />
          </div>
          <dt className="mt-2 font-grotesk text-[10.5px] font-semibold tracking-[0.18em] text-bone">{m.label}</dt>
          <p className="mt-0.5 hidden text-[12px] leading-snug text-ash sm:block short:hidden">{m.note}</p>
        </div>
      ))}
    </dl>
  )
}

/* 04 — ESTÁNDAR DE COCINA · métricas animadas + comparativa */
export function StandardSection() {
  const flat = useStore((s) => s.flatLight)
  const light = (v: boolean) => setState({ flatLight: v })
  return (
    <StageLayer index={3} labelledBy="standard-title">
      <div className="layer-pad absolute inset-0 flex items-end wide:items-center">
        <div className="relative w-full max-w-[640px] wide:max-w-[520px]">
          <span className="scrim" aria-hidden />
          <p className="eyebrow" data-reveal>
            FILOSOFÍA OPERATIVA
          </p>
          <h2 id="standard-title" aria-label="ESTÁNDAR DE COCINA" className="display mt-2 text-[clamp(2rem,min(4.4vw,9.5svh),4.4rem)] text-white" data-reveal>
            <span aria-hidden>
              ESTÁNDAR <br className="hidden wide:block short:hidden" />
              <span className="italic text-bone/90">de cocina</span>
            </span>
          </h2>
          <p className="mt-3 max-w-md text-[14.5px] leading-relaxed text-bone/80 tiny:hidden" data-reveal>
            Cada servicio combina precisión técnica, producto fresco del día y ritmo de sala cuidada.
          </p>

          <div data-reveal>
            <Metrics />
          </div>

          {/* la luz cuenta la comparación: al señalar "convencional" la escena pierde color y calidez */}
          <div className="pe hairline mt-5 grid grid-cols-2 border-t sm:mt-7 short:mt-4" data-reveal>
            <button
              type="button"
              aria-pressed={!flat}
              onMouseEnter={() => light(false)}
              onFocus={() => light(false)}
              onClick={() => light(false)}
              className="group pr-5 pt-4 text-left short:pt-3"
            >
              <span className="flex items-center gap-2 font-grotesk text-[10.5px] font-semibold tracking-[0.2em] text-[color:var(--ca)]">
                <span className={`h-1.5 w-1.5 rounded-full transition-colors ${flat ? 'bg-white/20' : 'bg-[color:var(--ca)]'}`} aria-hidden />
                COCINA DE AUTOR
              </span>
              <span className={`mt-1.5 block text-[13px] leading-relaxed transition-colors ${flat ? 'text-bone/55' : 'text-bone'}`}>
                Preparación diaria • Punto exacto • Balance de texturas
              </span>
            </button>
            <button
              type="button"
              aria-pressed={flat}
              onMouseEnter={() => light(true)}
              onMouseLeave={() => light(false)}
              onFocus={() => light(true)}
              onBlur={() => light(false)}
              onClick={() => light(!flat)}
              className="hairline group border-l pl-5 pt-4 text-left short:pt-3"
            >
              <span className={`flex items-center gap-2 font-grotesk text-[10.5px] font-semibold tracking-[0.2em] transition-colors ${flat ? 'text-bone' : 'text-ash'}`}>
                <span className={`h-1.5 w-1.5 rounded-full transition-colors ${flat ? 'bg-bone' : 'bg-white/20'}`} aria-hidden />
                COCINA CONVENCIONAL
              </span>
              <span className={`mt-1.5 block text-[13px] leading-relaxed transition-colors ${flat ? 'text-bone/90' : 'text-bone/55'}`}>
                Procesos estandarizados • Menor rotación • Menor detalle
              </span>
            </button>
          </div>
        </div>
      </div>
    </StageLayer>
  )
}
