import { SECTIONS, pad } from '../data/copy'
import { scrollToSection } from '../state/runtime'
import { actions, selectCartCount, useStore } from '../state/store'
import { Brand } from './Brand'

/* Barra superior: progreso de scroll, indicador de sección, marca y accesos. */
export function Navbar() {
  const section = useStore((s) => s.section)
  const solid = useStore((s) => s.navSolid)
  const count = useStore(selectCartCount)
  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-40">
      {/* velo superior: mantiene legible la barra sobre cualquier fondo */}
      <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-ink/70 via-ink/25 to-transparent" aria-hidden />
      {/* sobre la hoja de preguntas la barra es sólida: el contenido no se ve pasar por debajo */}
      <div
        className={`hairline absolute inset-x-0 top-0 h-[68px] border-b bg-ink transition-opacity duration-300 sm:h-[76px] ${solid ? 'opacity-100' : 'opacity-0'}`}
        aria-hidden
      />
      {/* barra de progreso: scaleX 0 → 1 desde la izquierda */}
      <div className="absolute inset-x-0 top-0 h-[2px]">
        <div
          id="scroll-progress"
          className="h-full origin-[left_center] scale-x-0"
          style={{ background: 'var(--ca)' }}
        />
      </div>
      <div className="relative flex items-center justify-between px-4 pt-3.5 sm:grid sm:grid-cols-[1fr_auto_1fr] sm:px-10 sm:pt-5 lg:px-14">
        {/* indicador de sección (≥ sm) */}
        <button
          type="button"
          onClick={() => scrollToSection(0)}
          className="pe hidden items-center gap-3 justify-self-start text-left sm:flex"
          aria-label={`Sección ${pad(section + 1)} de 06: ${SECTIONS[section]}`}
        >
          <span className="whitespace-nowrap font-grotesk text-[11px] font-semibold tracking-[0.2em] text-bone">
            {pad(section + 1)} <span className="text-ash">— 06</span>
          </span>
          <span className="hidden h-px w-8 bg-white/25 lg:block" />
          <span key={section} className="hidden animate-[fadeIn_.5s_ease] font-grotesk text-[10px] tracking-[0.2em] text-ash lg:block">
            {SECTIONS[section]}
          </span>
        </button>

        {/* marca: centrada en escritorio; a la izquierda, con el indicador debajo, en móvil */}
        <button
          type="button"
          onClick={() => scrollToSection(0)}
          className="pe flex flex-col items-start leading-none sm:items-center"
          aria-label="Restaurante Hong Kong — ir al inicio"
        >
          <Brand className="h-[34px] sm:h-[46px]" />
          <span className="mt-1 font-grotesk text-[9.5px] font-semibold tracking-[0.2em] text-bone sm:hidden">
            {pad(section + 1)} <span className="text-ash">— 06</span>
          </span>
        </button>

        {/* accesos */}
        <nav className="pe flex items-center gap-1.5 justify-self-end sm:gap-2" aria-label="Accesos principales">
          <button
            type="button"
            onClick={actions.openMenu}
            className="btn h-10 w-10 border border-white/15 bg-white/[0.03] px-0 text-bone hover:border-white/40 hover:text-white sm:h-auto sm:w-auto sm:border-0 sm:bg-transparent sm:px-4"
            aria-label="MENU"
          >
            <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden className="text-[color:var(--ca)]">
              <circle cx="3" cy="3" r="1.4" fill="currentColor" />
              <circle cx="9" cy="3" r="1.4" fill="currentColor" />
              <circle cx="3" cy="9" r="1.4" fill="currentColor" />
              <circle cx="9" cy="9" r="1.4" fill="currentColor" />
            </svg>
            <span className="hidden sm:inline">MENU</span>
          </button>
          <button
            type="button"
            onClick={() => actions.openManage('CARTA')}
            className="btn hidden px-3 text-bone/75 hover:text-white sm:inline-flex"
          >
            <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden>
              <path d="M2 4h8M13 4h1M2 12h1M6 12h8M10 2v4M3 10v4" strokeLinecap="round" />
            </svg>
            GESTIONAR
          </button>
          <button
            type="button"
            onClick={() => actions.openManage('CARTA')}
            className="btn-ghost h-10 w-10 px-0 sm:hidden"
            aria-label="Gestionar carta"
          >
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
              <path d="M2 4h8M13 4h1M2 12h1M6 12h8M10 2v4M3 10v4" strokeLinecap="round" />
            </svg>
          </button>
          <button
            type="button"
            onClick={actions.openCart}
            className="btn-solid h-10 px-4 sm:h-auto sm:px-5"
            aria-label={`Mi selección, ${count} productos`}
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
              <path d="M5 7h14l1 14H4L5 7Z" />
              <path d="M9 8V6a3 3 0 0 1 6 0v2" />
            </svg>
            <span className="hidden sm:inline">MI SELECCIÓN</span>
            <span className="grid h-5 min-w-[20px] place-items-center rounded-full bg-ink px-1 text-[10px] text-bone">{count}</span>
          </button>
        </nav>
      </div>
    </header>
  )
}
