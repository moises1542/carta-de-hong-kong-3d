import { DishCard, DishIndex, MenuSelector } from '../components/MenuSelector'
import { StageLayer } from '../components/StageLayer'
import { useWideLayout } from '../hooks/useWideLayout'

/* 02 — LA CARTA EN 3D
   Apaisado: ficha a la izquierda, el plato y su pedestal en el centro, y a la derecha
   la carta impresa (índice con líneas de puntos y precios).
   Vertical: plato arriba, ficha y fila de miniaturas abajo. */
export function CartaSection() {
  const wide = useWideLayout()
  return (
    <StageLayer index={1} labelledBy="carta-title">
      <div className="layer-pad absolute inset-0 flex flex-col">
        <div className="flex min-h-0 flex-1 flex-col wide:w-[392px]">
          <header className="relative">
            <span className="scrim" aria-hidden />
            <p className="eyebrow" data-reveal>
              SELECCIÓN EN VIVO
            </p>
            <h2
              id="carta-title"
              aria-label="LA CARTA EN 3D"
              className="display mt-2 whitespace-nowrap text-[clamp(2rem,min(3.9vw,8.5svh),3.8rem)] text-white"
              data-reveal
            >
              <span aria-hidden>
                LA CARTA <span className="italic text-bone/90">en 3D</span>
              </span>
            </h2>
          </header>
          <div className="mt-auto wide:mt-6" data-reveal>
            <DishCard />
          </div>
        </div>
        {!wide && (
          <div className="mt-4" data-reveal>
            <MenuSelector />
          </div>
        )}
      </div>

      {wide && (
        <div className="absolute bottom-14 right-10 lg:right-14 short:bottom-12" data-reveal>
          <DishIndex />
        </div>
      )}
    </StageLayer>
  )
}
