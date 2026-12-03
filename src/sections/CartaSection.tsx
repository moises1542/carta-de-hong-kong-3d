import { DishCard, DishIndex, MenuSelector, RealPhoto } from '../components/MenuSelector'
import { StageLayer } from '../components/StageLayer'
import { useWideLayout } from '../hooks/useWideLayout'

/* 02 — LA CARTA EN 3D
   Apaisado: ficha a la izquierda, el plato 3D y su pedestal en el centro y, a su costado,
   la foto real del plato sobre la carta (categorías, búsqueda, precios).
   Vertical: plato arriba, ficha con foto real y fila de miniaturas abajo. */
export function CartaSection() {
  const wide = useWideLayout()
  return (
    <StageLayer index={1} labelledBy="carta-title">
      <div className="layer-pad absolute inset-0 flex flex-col">
        <div className="flex min-h-0 flex-1 flex-col wide:w-[392px]">
          <header className="relative">
            <span className="scrim" aria-hidden />
            <p className="eyebrow" data-reveal>
              NUESTRA CARTA · 97 PLATOS Y BEBIDAS
            </p>
            <h2
              id="carta-title"
              aria-label="LA CARTA EN 3D"
              className="display mt-2 whitespace-nowrap text-[clamp(2rem,min(3.6vw,8svh),3.5rem)] text-white"
              data-reveal
            >
              <span aria-hidden>
                LA CARTA <span className="italic text-bone/90">en 3D</span>
              </span>
            </h2>
          </header>
          <div className="mt-auto wide:mt-5" data-reveal>
            <DishCard withPhoto={!wide} />
          </div>
        </div>
        {!wide && (
          <div className="mt-4" data-reveal>
            <MenuSelector />
          </div>
        )}
      </div>

      {wide && (
        <div className="absolute bottom-16 right-10 top-[92px] flex w-[clamp(270px,23vw,340px)] flex-col justify-between gap-4 lg:right-14 short:bottom-12 short:top-[84px]">
          <div data-reveal>
            <RealPhoto />
          </div>
          <div data-reveal>
            <DishIndex />
          </div>
        </div>
      )}
    </StageLayer>
  )
}
