import { resolveImage, type Dish } from '../data/dishes'

/** Miniatura del plato: su foto si la tiene; si no, un glifo de plato (aro de cerámica y
 *  un disco con los colores del plato), el mismo lenguaje para todos los tamaños. */
export function DishThumb({
  dish,
  size = 40,
  className = 'rounded-xl',
}: {
  dish: Pick<Dish, 'primary' | 'secondary' | 'image' | 'name'>
  size?: number
  className?: string
}) {
  const src = resolveImage(dish.image)
  return (
    <span
      className={`relative block shrink-0 overflow-hidden bg-[#17130f] ring-1 ring-white/15 ${className}`}
      style={{ width: size, height: size }}
    >
      {src ? (
        <img
          src={src}
          alt=""
          loading="lazy"
          draggable={false}
          className={`absolute inset-0 h-full w-full ${/\.png$|^data:image\/(png|webp)/i.test(src) ? 'object-contain p-[6%]' : 'object-cover'}`}
          onError={(e) => (e.currentTarget.style.display = 'none')}
        />
      ) : (
        <>
          <span className="absolute inset-[9%] rounded-full border border-bone/30 bg-[#221c17]" />
          <span
            className="absolute inset-[27%] rounded-full"
            style={{ background: `radial-gradient(circle at 35% 30%, ${dish.secondary}, ${dish.primary} 70%)` }}
          />
        </>
      )}
    </span>
  )
}
