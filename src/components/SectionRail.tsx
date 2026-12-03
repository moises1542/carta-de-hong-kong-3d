import { SECTIONS, pad } from '../data/copy'
import { scrollToSection } from '../state/runtime'
import { useStore } from '../state/store'

/* Raíl lateral de secciones: seis marcas finas; la activa se alarga y muestra su número.
   Al pasar el cursor aparece el nombre. Solo en pantallas grandes. */
export function SectionRail() {
  const section = useStore((s) => s.section)
  return (
    <nav
      aria-label="Secciones"
      className="fixed right-4 top-1/2 z-30 hidden -translate-y-1/2 flex-col items-end gap-1 lg:flex"
    >
      {SECTIONS.map((name, i) => {
        const on = section === i
        return (
          <button
            key={name}
            type="button"
            onClick={() => scrollToSection(i)}
            aria-label={`${pad(i + 1)}. ${name}`}
            aria-current={on ? 'true' : undefined}
            className="group flex h-6 items-center justify-end gap-2.5"
          >
            <span className="pointer-events-none translate-x-1 whitespace-nowrap rounded-full bg-black/70 px-2.5 py-1 font-grotesk text-[9.5px] tracking-[0.2em] text-bone opacity-0 transition-[opacity,transform] duration-300 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100">
              {name}
            </span>
            <span className={`font-grotesk text-[9.5px] font-semibold tracking-[0.14em] transition-opacity duration-300 ${on ? 'text-bone opacity-100' : 'opacity-0'}`}>
              {pad(i + 1)}
            </span>
            <span
              className={`h-px transition-[width,background-color] duration-500 ${on ? 'w-7 bg-[color:var(--ca)]' : 'w-3 bg-white/35 group-hover:w-5 group-hover:bg-white/70'}`}
              aria-hidden
            />
          </button>
        )
      })}
    </nav>
  )
}
