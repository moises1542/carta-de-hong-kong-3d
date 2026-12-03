import { useState, type FormEvent } from 'react'
import { StageLayer } from '../components/StageLayer'

const INTERESTS = ['MENÚS DEGUSTACIÓN', 'NOCHES ESPECIALES', 'RESERVAS PRIORITARIAS'] as const
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

/* 05 — MESA PRIVADA · lista de invitados con validación, carga y confirmación */
export function PrivateTableSection() {
  const [email, setEmail] = useState('')
  const [interests, setInterests] = useState<string[]>(['MENÚS DEGUSTACIÓN'])
  const [error, setError] = useState<string | null>(null)
  const [status, setStatus] = useState<'idle' | 'sending' | 'done'>('idle')

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!EMAIL.test(email.trim())) {
      setError('Introduce un correo electrónico válido.')
      return
    }
    if (interests.length === 0) {
      setError('Elige al menos un tipo de aviso.')
      return
    }
    setError(null)
    setStatus('sending')
    window.setTimeout(() => {
      try {
        const key = 'brasa-sal:mesa-privada'
        const list = JSON.parse(localStorage.getItem(key) || '[]')
        list.push({ email: email.trim(), interests, createdAt: new Date().toISOString() })
        localStorage.setItem(key, JSON.stringify(list))
      } catch {
        /* sin almacenamiento local */
      }
      setStatus('done')
    }, 1200)
  }

  return (
    <StageLayer index={4} labelledBy="private-title">
      <div className="layer-pad absolute inset-0 flex flex-col items-center text-center">
        <div className="relative mt-[2vh] w-full max-w-[620px] sm:mt-[4vh] short:mt-0">
          <span className="scrim scrim-center" aria-hidden />
          <p className="eyebrow" data-reveal>
            AVISOS Y MENÚS DE TEMPORADA
          </p>
          <h2 id="private-title" aria-label="MESA PRIVADA" className="display mt-2 text-[clamp(2.4rem,min(6.4vw,11svh),5.8rem)] text-white short:mt-1" data-reveal>
            <span aria-hidden>
              MESA <span className="italic text-bone/90">privada</span>
            </span>
          </h2>
          <p className="mx-auto mt-3 max-w-md text-[14.5px] leading-relaxed text-bone/85 short:mt-2" data-reveal>
            Recibe avisos de menús degustación, noches especiales y aperturas de reservas prioritarias.
          </p>

          <div className="pe mt-5 sm:mt-6 short:mt-4" data-reveal>
            {status === 'done' ? (
              <div className="mx-auto flex max-w-xl items-center gap-4 rounded-[22px] border border-white/12 bg-[rgba(12,10,9,0.8)] p-5 text-left" role="status" aria-live="polite">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[color:var(--ca)] text-ink">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                    <path d="M5 12.5l4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
                <p className="font-grotesk text-[13px] font-semibold tracking-[0.12em] text-bone">
                  LISTO. TE AVISAREMOS ANTES DEL PRÓXIMO MENÚ ESPECIAL.
                </p>
              </div>
            ) : (
              <form onSubmit={submit} noValidate className="mx-auto max-w-xl">
                <div className="flex flex-wrap justify-center gap-x-5 gap-y-2" role="group" aria-label="Tipos de aviso">
                  {INTERESTS.map((i) => {
                    const on = interests.includes(i)
                    return (
                      <button
                        key={i}
                        type="button"
                        aria-pressed={on}
                        onClick={() => setInterests((l) => (on ? l.filter((x) => x !== i) : [...l, i]))}
                        className={`flex items-center gap-2 font-grotesk text-[10.5px] font-semibold tracking-[0.18em] transition-colors ${on ? 'text-white' : 'text-ash hover:text-bone'}`}
                      >
                        <span
                          className={`grid h-3.5 w-3.5 place-items-center rounded-full border transition-colors ${on ? 'border-[color:var(--ca)] bg-[color:var(--ca)]' : 'border-white/35'}`}
                          aria-hidden
                        >
                          {on && <span className="h-1 w-1 rounded-full bg-ink" />}
                        </span>
                        {i}
                      </button>
                    )
                  })}
                </div>
                <div className="group/field mx-auto mt-5 flex max-w-[520px] flex-col gap-3 border-b border-bone/35 pb-2 transition-colors focus-within:border-[color:var(--ca)] sm:flex-row sm:items-center short:mt-4">
                  <label htmlFor="pt-email" className="sr-only">
                    Correo electrónico
                  </label>
                  <input
                    id="pt-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value)
                      if (error) setError(null)
                    }}
                    aria-invalid={!!error}
                    aria-describedby={error ? 'pt-error' : undefined}
                    placeholder="TU CORREO ELECTRÓNICO"
                    className="min-w-0 flex-1 bg-transparent px-1 py-2.5 text-center font-grotesk text-[13px] tracking-[0.14em] text-bone placeholder:text-ash/80 focus:outline-none sm:text-left"
                  />
                  <button type="submit" className="btn-solid shrink-0 py-2.5" disabled={status === 'sending'}>
                    {status === 'sending' ? (
                      <>
                        <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-ink/30 border-t-ink" aria-hidden />
                        ENVIANDO…
                      </>
                    ) : (
                      'UNIRME A LA LISTA'
                    )}
                  </button>
                </div>
                {error && (
                  <p id="pt-error" className="field-error mt-2" role="alert">
                    {error}
                  </p>
                )}
              </form>
            )}
          </div>
        </div>
      </div>
    </StageLayer>
  )
}
