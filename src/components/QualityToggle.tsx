import { useWideLayout } from '../hooks/useWideLayout'
import { actions, useStore } from '../state/store'

/* Selector discreto de calidad gráfica (esquina inferior derecha): solo texto.
   Se oculta cuando la hoja de preguntas cubre la escena y, en móvil, fuera de la portada. */
export function QualityToggle() {
  const quality = useStore((s) => s.settings.quality)
  const wide = useWideLayout()
  // en vertical (móvil / tablet) el pie de las escenas lo ocupa el selector de platos: solo se ve en la portada
  const hidden = useStore((s) => s.section === 5 || (s.section !== 0 && !wide))
  return (
    <div
      role="group"
      aria-label="Calidad gráfica"
      aria-hidden={hidden}
      style={{ pointerEvents: hidden ? 'none' : 'auto' }}
      className={`fixed bottom-4 right-4 z-30 flex items-center gap-2 font-grotesk text-[10px] font-semibold tracking-[0.2em] transition-opacity duration-500 sm:bottom-5 sm:right-10 lg:right-14 ${
        hidden ? 'opacity-0' : 'opacity-60 focus-within:opacity-100 hover:opacity-100'
      }`}
    >
      {(['ECO', 'ULTRA'] as const).map((q, i) => (
        <span key={q} className="flex items-center gap-2">
          {i > 0 && <span className="text-white/25" aria-hidden>/</span>}
          <button
            type="button"
            aria-pressed={quality === q}
            title={q === 'ULTRA' ? 'Calidad ULTRA: sombras, reflejos y post-procesado' : 'Calidad ECO: máxima fluidez'}
            tabIndex={hidden ? -1 : 0}
            onClick={() => actions.setSettings({ quality: q })}
            className={`border-b py-1 transition-colors coarse:py-2.5 ${
              quality === q ? 'border-[color:var(--ca)] text-bone' : 'border-transparent text-bone/45 hover:text-bone'
            }`}
          >
            {q}
          </button>
        </span>
      ))}
    </div>
  )
}
