import { CursorBadge } from './components/CursorBadge'
import { FaqSection } from './components/FaqSection'
import { IntroCurtain } from './components/IntroCurtain'
import { MenuDrawer } from './components/MenuDrawer'
import { MenuManagerPanel } from './components/MenuManagerPanel'
import { Navbar } from './components/Navbar'
import { CartDrawer, CreditsDialog, DeliveryDialog, PhotoViewer, QuickOrder } from './components/Overlays'
import { QualityToggle } from './components/QualityToggle'
import { ReservationModal } from './components/ReservationModal'
import { SectionRail } from './components/SectionRail'
import { Toast } from './components/Toast'
import { useDishTransition } from './hooks/useDishTransition'
import { usePointer } from './hooks/usePointer'
import { useSmoothScroll } from './hooks/useSmoothScroll'
import { SceneCanvas } from './scene/SceneCanvas'
import { useStore } from './state/store'
import { AnatomySection } from './sections/AnatomySection'
import { CartaSection } from './sections/CartaSection'
import { HeroSection } from './sections/HeroSection'
import { AboutSection } from './sections/AboutSection'
import { OffersSection } from './sections/OffersSection'

export default function App() {
  const flatLight = useStore((s) => s.flatLight)
  useSmoothScroll()
  useDishTransition()
  usePointer()

  return (
    <>
      {/* escena 3D fija detrás del contenido */}
      <div
        className="fixed inset-0 z-0 transition-[filter] duration-700 ease-out"
        style={{ filter: flatLight ? 'saturate(0.12) brightness(0.72) contrast(0.92)' : 'none' }}
      >
        <SceneCanvas />
      </div>
      {/* viñeta de lente: oscurece esquinas, barra y pie con una caída elíptica (nunca una franja) */}
      <div
        className="pointer-events-none fixed inset-0 z-[1]"
        style={{
          background:
            'radial-gradient(ellipse 120% 100% at 50% 46%, rgba(6,5,4,0) 54%, rgba(6,5,4,0.36) 82%, rgba(6,5,4,0.66) 100%)',
        }}
        aria-hidden
      />

      <Navbar />

      {/* Secciones 1–5: escenas fijas (StageLayer) que entran y salen según el scroll.
          Sección 6: hoja sólida en flujo normal que sube sobre la escena.
          El contenido no captura el puntero salvo en elementos interactivos (.pe),
          así el usuario puede arrastrar el plato 3D en cualquier escena. */}
      <main id="scroll-root" className="pointer-events-none relative z-10">
        <HeroSection />
        <CartaSection />
        <AnatomySection />
        <OffersSection />
        <AboutSection />
        <FaqSection />
      </main>

      <SectionRail />
      <QualityToggle />
      <CursorBadge />
      <MenuDrawer />
      <MenuManagerPanel />
      <ReservationModal />
      <PhotoViewer />
      <CartDrawer />
      <DeliveryDialog />
      <CreditsDialog />
      <QuickOrder />
      <Toast />
      <IntroCurtain />
    </>
  )
}
