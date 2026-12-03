import { useStore } from '../state/store'

export function Toast() {
  const toast = useStore((s) => s.toast)
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-16 z-[60] flex justify-center px-4 sm:bottom-6" aria-live="polite">
      {toast && (
        <p
          key={toast.id}
          className="animate-[fadeIn_.35s_ease] rounded-full border border-white/15 bg-[#151210]/95 px-5 py-2.5 font-grotesk text-[11px] tracking-[0.14em] text-bone shadow-2xl"
        >
          {toast.text}
        </p>
      )}
    </div>
  )
}
