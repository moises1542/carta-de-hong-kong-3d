import { useEffect, useState, type FormEvent } from 'react'
import { useOverlay } from '../hooks/useOverlay'
import { selectActiveDish, setState, useStore } from '../state/store'
import { CloseButton, OverlayShell } from './Overlay'

/* RESERVAR — modal funcional de reserva/consulta con validación y confirmación. */

const PEOPLE = ['2', '4', '6', '8+'] as const
const OCCASIONS = ['Cena', 'Celebración', 'Evento / Grupo'] as const

interface Form {
  name: string
  contact: string
  date: string
  people: (typeof PEOPLE)[number]
  occasion: (typeof OCCASIONS)[number]
  message: string
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const PHONE = /^\+?[\d\s()-]{7,18}$/

function validate(f: Form) {
  const e: Partial<Record<keyof Form, string>> = {}
  if (f.name.trim().length < 2) e.name = 'Indica tu nombre.'
  if (!EMAIL.test(f.contact.trim()) && !PHONE.test(f.contact.trim()))
    e.contact = 'Escribe un correo válido o un teléfono (mín. 7 dígitos).'
  if (!f.date) e.date = 'Elige una fecha.'
  else if (f.date < today()) e.date = 'La fecha no puede estar en el pasado.'
  if (f.message.length > 500) e.message = 'Máximo 500 caracteres.'
  return e
}

const today = () => {
  const d = new Date()
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset())
  return d.toISOString().slice(0, 10)
}

const initial = (): Form => ({ name: '', contact: '', date: '', people: '2', occasion: 'Cena', message: '' })

export function ReservationModal() {
  const open = useStore((s) => s.reservationOpen)
  const dish = useStore(selectActiveDish)
  const close = () => setState({ reservationOpen: false })
  const { mounted, rootRef, panelRef, backdropRef } = useOverlay(open, close, { from: 'bottom' })
  const [form, setForm] = useState<Form>(initial)
  const [touched, setTouched] = useState(false)
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent'>('idle')

  useEffect(() => {
    if (open && status === 'sent') {
      setStatus('idle')
      setForm(initial())
      setTouched(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  if (!mounted) return null
  const errors = touched ? validate(form) : {}
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => ({ ...f, [k]: v }))

  const submit = (e: FormEvent) => {
    e.preventDefault()
    setTouched(true)
    if (Object.keys(validate(form)).length) return
    setStatus('sending')
    window.setTimeout(() => {
      try {
        const key = 'brasa-sal:reservas'
        const list = JSON.parse(localStorage.getItem(key) || '[]')
        list.push({ ...form, createdAt: new Date().toISOString() })
        localStorage.setItem(key, JSON.stringify(list))
      } catch {
        /* sin almacenamiento local */
      }
      setStatus('sent')
    }, 1100)
  }

  return (
    <OverlayShell label="Reserva tu mesa" rootRef={rootRef} backdropRef={backdropRef} onClose={close} className="grid place-items-center p-3 sm:p-6">
      <div
        ref={panelRef}
        className="relative z-10 max-h-[94svh] w-full max-w-[640px] overflow-y-auto rounded-[20px] border border-white/10 bg-[#100d0c] p-5 shadow-[0_40px_120px_rgba(0,0,0,0.7)] sm:p-8 short:sm:p-6"
        data-lenis-prevent
      >
        <div className="flex items-start justify-between gap-4" data-stagger>
          <div>
            <p className="eyebrow">BRASA &amp; SAL · RESERVAS</p>
            <h2 className="display mt-2 text-[clamp(1.7rem,min(5.4vw,7svh),3rem)] sm:whitespace-nowrap">RESERVA TU MESA</h2>
          </div>
          <CloseButton onClick={close} />
        </div>

        {status === 'sent' ? (
          <div className="py-10 text-center" role="status" aria-live="polite">
            <div className="mx-auto grid h-16 w-16 place-items-center rounded-full border border-[color:var(--ca)] text-[color:var(--ca)]">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
                <path d="M5 12.5l4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <p className="mx-auto mt-6 max-w-sm font-grotesk text-[14px] font-semibold tracking-[0.14em] text-bone">
              SOLICITUD ENVIADA. CONFIRMAREMOS LOS DETALLES PRONTO.
            </p>
            <p className="mt-3 text-[13px] text-ash">
              {form.name.trim()} · {form.people} personas · {form.occasion} · {form.date}
            </p>
            <button type="button" className="btn-ghost mt-8" onClick={close}>
              VOLVER A LA EXPERIENCIA
            </button>
          </div>
        ) : (
          <form className="mt-6 grid gap-4 short:mt-4 short:gap-3" onSubmit={submit} noValidate>
            <div className="grid gap-4 sm:grid-cols-2" data-stagger>
              <div>
                <label className="field-label" htmlFor="r-name">NOMBRE</label>
                <input
                  id="r-name"
                  className="field"
                  autoComplete="name"
                  value={form.name}
                  aria-invalid={!!errors.name}
                  onChange={(e) => set('name', e.target.value)}
                  placeholder="Nombre y apellido"
                />
                {errors.name && <p className="field-error">{errors.name}</p>}
              </div>
              <div>
                <label className="field-label" htmlFor="r-contact">CORREO O TELÉFONO</label>
                <input
                  id="r-contact"
                  className="field"
                  autoComplete="email"
                  value={form.contact}
                  aria-invalid={!!errors.contact}
                  onChange={(e) => set('contact', e.target.value)}
                  placeholder="tu@correo.com o +51 999 999 999"
                />
                {errors.contact && <p className="field-error">{errors.contact}</p>}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-[1fr_1.3fr]" data-stagger>
              <div>
                <span className="field-label" id="r-people">PERSONAS</span>
                <div className="seg" role="group" aria-labelledby="r-people">
                  {PEOPLE.map((p) => (
                    <button key={p} type="button" aria-pressed={form.people === p} onClick={() => set('people', p)}>
                      {p}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="field-label" htmlFor="r-date">FECHA</label>
                <input
                  id="r-date"
                  type="date"
                  min={today()}
                  className="field [color-scheme:dark]"
                  value={form.date}
                  aria-invalid={!!errors.date}
                  onChange={(e) => set('date', e.target.value)}
                />
                {errors.date && <p className="field-error">{errors.date}</p>}
              </div>
            </div>

            <div data-stagger>
              <span className="field-label" id="r-occasion">OCASIÓN</span>
              <div className="seg" role="group" aria-labelledby="r-occasion">
                {OCCASIONS.map((o) => (
                  <button key={o} type="button" aria-pressed={form.occasion === o} onClick={() => set('occasion', o)}>
                    {o}
                  </button>
                ))}
              </div>
            </div>

            <div data-stagger>
              <label className="field-label" htmlFor="r-message">MENSAJE</label>
              <textarea
                id="r-message"
                rows={2}
                className="field resize-none"
                value={form.message}
                aria-invalid={!!errors.message}
                onChange={(e) => set('message', e.target.value)}
                placeholder={`Alergias, preferencias o el plato que te gustaría probar (p. ej. ${dish.name}).`}
              />
              {errors.message && <p className="field-error">{errors.message}</p>}
            </div>

            <div className="mt-2 flex flex-col-reverse items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between" data-stagger>
              <p className="text-[12px] text-ash">Te responderemos con la confirmación y los detalles de tu mesa.</p>
              <button type="submit" className="btn-solid min-w-[210px]" disabled={status === 'sending'}>
                {status === 'sending' ? (
                  <>
                    <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-ink/30 border-t-ink" aria-hidden />
                    ENVIANDO…
                  </>
                ) : (
                  'SOLICITAR RESERVA'
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </OverlayShell>
  )
}
