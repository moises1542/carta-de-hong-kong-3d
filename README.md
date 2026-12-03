# BRASA & SAL — Experiencia 3D interactiva

Sitio web 3D para un restaurante de cocina contemporánea, hecho con **React 18 + TypeScript + Vite + Tailwind CSS + React Three Fiber**. La cámara se mueve con el scroll (Lenis + GSAP ScrollTrigger). La carta se gestiona en tiempo real y se guarda en `localStorage`.

## Puesta en marcha

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # build de producción en /dist
npm run preview    # sirve el build
```

Requisitos: Node 18 o superior.

## Árbol de archivos

```
brasa-y-sal/
├── index.html                  # Google Fonts: Cormorant Garamond · Space Grotesk · Inter
├── package.json
├── vite.config.ts · tsconfig.json · tailwind.config.js · postcss.config.js
├── public/
│   ├── favicon.svg
│   └── dishes/                 # fotos de los platos (lomo saltado, causa, tacacho, ají de gallina)
└── src/
    ├── main.tsx · App.tsx · index.css
    ├── data/
    │   ├── dishes.ts           # tipos, carta por defecto, validación, import/export JSON, persistencia
    │   └── copy.ts             # textos de navegación, FAQ y pie
    ├── state/
    │   ├── store.ts            # store reactivo (useSyncExternalStore) + acciones CRUD + borrador en vivo
    │   └── runtime.ts          # estado mutable por frame (scroll, puntero, colores animados, arrastre)
    ├── hooks/
    │   ├── useSmoothScroll.ts  # Lenis (lerp 0.08) + gsap.ticker + ScrollTrigger, etapa 0→5, capa activa, ajuste a secciones y teclado
    │   ├── useDishTransition.ts# stagger del cambio de plato: color → 3D → textos
    │   ├── useReveal.ts        # entrada de textos por sección (y 28 → 0, 0.7s, top 78%)
    │   ├── useOverlay.ts       # apertura/cierre de MENU, MANAGE y RESERVAR (Escape / clic fuera)
    │   └── usePointer.ts
    ├── scene/
    │   ├── SceneCanvas.tsx     # Canvas R3F, calidad ULTRA/ECO, PerformanceMonitor, post-procesado, fallback WebGL
    │   ├── DishShowcase3D.tsx  # composiciones procedurales, carrusel con física spring, pedestal + cartela, inspección 360°
    │   ├── DiningStage.tsx     # shader GLSL de fondo, mesa reflectante, 160 partículas GPU, iluminación de 4 puntos
    │   ├── CameraRig.tsx       # trayectoria por sección con damp + parallax del puntero
    │   ├── choreography.ts     # keyframes de cámara / modelo / fondo por sección
    │   ├── PeruvianDishes.tsx  # lomo saltado, causa, tacacho y ají de gallina modelados en 3D
    │   ├── dishParts.tsx       # piezas reutilizables (vajilla, dispersión, hierbas, copita)
    │   ├── PhotoCard.tsx       # opción de foto en cartela
    │   ├── anchors.ts          # coordenadas 3D de los hotspots por presentación
    │   └── resources.ts        # geometrías, materiales PBR y texturas Canvas 2D cacheadas (+ disposeAll)
    ├── components/
    │   ├── Navbar.tsx · MenuDrawer.tsx · ReservationModal.tsx · FaqSection.tsx
    │   ├── MenuSelector.tsx    # ficha del plato + selector de la carta
    │   ├── MenuManagerPanel.tsx# CARTA · AGREGAR / EDITAR · ESCENA Y DATOS
    │   ├── StageLayer.tsx      # capa fija de una sección (entra / sale según el scroll)
    │   ├── SectionRail.tsx · CursorBadge.tsx · IntroCurtain.tsx   # raíl de secciones, cursor "GIRAR", telón de entrada
    │   ├── Hotspots.tsx        # <Html occlude> con tarjeta y línea conectora SVG
    │   └── Overlay.tsx · QualityToggle.tsx · Toast.tsx
    └── sections/
        ├── HeroSection.tsx · CartaSection.tsx · AnatomySection.tsx
        └── StandardSection.tsx · PrivateTableSection.tsx
```

## Cómo funciona

- **Escenas fijas**: las secciones 1 a 5 son capas a pantalla completa (`StageLayer`). El scroll solo hace avanzar la cámara; el texto de cada sección entra al llegar a su parada y sale antes de que entre el siguiente, así que nunca hay dos secciones en pantalla ni nada pasa por debajo de la barra. A mitad de camino solo se ve la escena 3D.
- **Ajuste a secciones**: al soltar el scroll la página se asienta en la parada más cercana (hay que recorrer un 14 % de una sección para avanzar). Con el teclado, flechas, Re Pág / Av Pág y espacio mueven una escena.
- **Preguntas frecuentes**: la sección 6 es una hoja opaca que sube sobre la escena y dentro de ella el scroll es libre.
- **Portada**: el título está partido en profundidad. "FUEGO," es un plano 3D detrás del plato y "tiempo y origen" va delante en HTML.
- **Diseño adaptable**: en pantallas apaisadas el texto va en una columna a la izquierda y el plato a la derecha; en vertical (móvil y tablet de pie) el plato va arriba y el texto abajo. Los tamaños de letra tienen en cuenta también el alto de la pantalla.
- **Color**: la interfaz usa un único acento de marca (`--ca` en `src/index.css`). Los colores de cada plato solo tiñen la escena 3D (fondo, luces, anillo del pedestal) y las muestras de color.
- **Carta dinámica**: todo sale del store central. Agregar, editar, duplicar, eliminar o reordenar un plato actualiza al instante el modelo 3D, las luces de acento, el shader de fondo, la placa del pedestal, los hotspots y las fichas. La carta nunca puede quedar vacía.
- **Vista previa en vivo**: mientras editas o creas un plato, la escena muestra el borrador. "CANCELAR" o cerrar el panel lo descarta.
- **Carta inicial (8 platos)**: Pulpo al carbón, Lomo saltado, Corvina cítrica, Causa limeña, Entraña de autor, Tacacho con cecina, Ají de gallina y Cacao & humo.
- **Presentaciones 3D**: cada plato está modelado en 3D por código, sin archivos externos. Los 4 platos peruanos (Lomo saltado, Causa limeña, Tacacho con cecina y Ají de gallina) se modelaron a partir de sus fotos de referencia: arroz con granos, papas fritas, tiras de lomo, capas de causa, cecina con marcas de parrilla, sarza criolla, crema de ají, huevo, aceituna, etc. Hay además 5 composiciones de autor (tentáculo, corte marino, corte a la parrilla, postre y cóctel). Al crear un plato nuevo eliges la que más se parezca en "Presentación 3D". La opción "Fotografía en cartela" muestra una foto en un marco en lugar de un modelo.
- **Fotos**: las fotos de los platos se muestran en la ficha del plato, el selector, el MENU y el panel MANAGE. Las de la carta inicial están en `public/dishes/`; para cambiar una, reemplaza el archivo manteniendo el nombre. Desde MANAGE › AGREGAR / EDITAR puedes subir una foto (se reduce automáticamente para que quepa en el navegador) o pegar una URL `https://`.
- **Import / Export**: el JSON exportado incluye `dishes` y `settings`. Al importar, cada plato se valida y los inválidos se descartan.
- **Calidad**: ULTRA activa dpr adaptativo [1, 2], sombras suaves, mesa reflectante, cristal con transmisión y bloom/viñeta/grano. ECO usa dpr 1 sin sombras ni post-procesado. En móviles y equipos de 4 núcleos o menos arranca en ECO.
- **Formularios**: la reserva y la lista de MESA PRIVADA validan los datos y muestran estado de carga y confirmación. Como no hay backend, guardan las solicitudes en `localStorage` (`brasa-sal:reservas`, `brasa-sal:mesa-privada`). Para conectarlos a un servidor real, sustituye el `setTimeout` de `ReservationModal.tsx` y de `PrivateTableSection.tsx` por tu llamada a la API.
