import { StageLayer } from '../components/StageLayer'
import { scrollToSection } from '../state/runtime'
import { actions, setState, useStore } from '../state/store'

/* 05 — NOSOTROS · "Tu lugar de siempre", con la fachada real del local.
   El plato gira en cámara lenta debajo del texto. */
export function AboutSection() {
  const delivery = useStore((s) => s.delivery)
  return (
    <StageLayer index={4} labelledBy="about-title">
      <div className="layer-pad absolute inset-0 flex flex-col items-center text-center">
        <div className="relative mt-[1vh] w-full max-w-[760px] sm:mt-[3vh] short:mt-0">
          <span className="scrim scrim-center" aria-hidden />
          <p className="eyebrow" data-reveal>
            NOSOTROS
          </p>
          <h2 id="about-title" aria-label="TU LUGAR DE SIEMPRE" className="display mt-2 text-[clamp(2.2rem,min(5vw,8.5svh),4.4rem)] text-white sm:whitespace-nowrap short:mt-1" data-reveal>
            <span aria-hidden>
              TU LUGAR <span className="italic text-bone/90">de siempre.</span>
            </span>
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-[14.5px] leading-relaxed text-bone/85 short:mt-2" data-reveal>
            Hay comidas que se recuerdan por su sabor y otras, por la compañía. En Restaurante Hong Kong queremos que disfrutes de las dos: desde un jugo
            para empezar la mañana hasta una porción familiar para compartir.
          </p>

          <div className="pe mx-auto mt-4 flex max-w-[640px] flex-col items-center gap-4 rounded-[20px] border border-white/10 bg-[rgba(12,10,9,0.72)] p-3 text-left backdrop-blur-sm sm:flex-row short:mt-3" data-reveal>
            <figure className="shrink-0">
              <img
                src={`${import.meta.env.BASE_URL}hk/local-hong-kong.webp`}
                alt="Fotografía real de la fachada del restaurante Hong Kong"
                className="h-[clamp(84px,14svh,118px)] w-[clamp(110px,18svh,150px)] rounded-xl object-cover ring-1 ring-white/10"
              />
              <figcaption className="mt-1 text-center font-grotesk text-[9px] tracking-[0.16em] text-ash">LA FACHADA DE HONG KONG</figcaption>
            </figure>
            <div className="min-w-0 flex-1">
              <p className="text-[13.5px] leading-relaxed text-bone/80">
                Ven en familia, con amigos o date un gusto por tu cuenta. Aquí, el buen momento empieza en la mesa.
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                <button type="button" className="btn-solid !px-4 !py-2" onClick={() => scrollToSection(1)}>
                  VER LA CARTA
                </button>
                <button type="button" className="btn-accent !px-4 !py-2" onClick={() => setState({ deliveryOpen: true })}>
                  {delivery === 'delivery' ? 'DELIVERY' : delivery === 'pickup' ? 'RECOJO EN LOCAL' : 'CÓMO PEDIR'}
                </button>
                <button type="button" className="btn-accent !px-4 !py-2" onClick={actions.openReservation}>
                  RESERVAR
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </StageLayer>
  )
}
