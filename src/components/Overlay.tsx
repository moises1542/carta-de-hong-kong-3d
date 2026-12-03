import type { ReactNode, RefObject } from 'react'

/* Contenedor común de overlays: fondo oscurecido con blur(12px) y cierre al hacer clic fuera. */
export function OverlayShell({
  label,
  rootRef,
  backdropRef,
  onClose,
  children,
  className = '',
}: {
  label: string
  rootRef: RefObject<HTMLDivElement>
  backdropRef: RefObject<HTMLDivElement>
  onClose: () => void
  children: ReactNode
  className?: string
}) {
  return (
    <div ref={rootRef} role="dialog" aria-modal="true" aria-label={label} tabIndex={-1} data-autofocus className={`fixed inset-0 z-50 outline-none ${className}`}>
      <div
        ref={backdropRef}
        className="absolute inset-0 bg-[rgba(6,5,4,0.62)] backdrop-blur-[12px]"
        onClick={onClose}
        aria-hidden
      />
      {children}
    </div>
  )
}

export function CloseButton({ onClick, label = 'CERRAR' }: { onClick: () => void; label?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="group flex shrink-0 items-center gap-3 font-grotesk text-[10px] font-semibold tracking-[0.22em] text-bone/70 transition-colors hover:text-white"
    >
      <span className="hidden sm:inline">{label}</span>
      <span className="grid h-10 w-10 place-items-center rounded-full border border-white/20 transition-colors group-hover:border-white/50">
        <svg width="11" height="11" viewBox="0 0 10 10" aria-hidden>
          <path d="M1 1l8 8M9 1L1 9" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      </span>
    </button>
  )
}
