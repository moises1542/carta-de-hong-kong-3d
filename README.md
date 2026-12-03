# RESTAURANTE HONG KONG — Carta en 3D (versión Brasa & Sal)

La carta completa del Restaurante Hong Kong (97 platos y bebidas, 104 porciones con precios en soles) montada sobre la experiencia 3D de Brasa & Sal: **cada plato y bebida se ve en 3D y, a su costado, su foto real**, que se puede abrir y acercar con VER EN DETALLE.

## Qué se trajo de Hong Kong

| Hong Kong (PHP) | Aquí |
| --- | --- |
| Carta `data/menu.php` (desayunos, especialidades del mar, criollos, bebidas) | `src/data/carta-hong-kong.ts` con los 97 productos, subcategorías y porciones Personal / Familiar |
| Fotos `assets/img/menu` | `public/hk/menu` · se muestran junto al modelo 3D, en la ficha, miniaturas y visor con zoom |
| Filtros por categoría, subcategoría y búsqueda | Panel de la carta (sección 02) y gestor |
| Carrito "Mi selección" con cantidades | Botón MI SELECCIÓN (se guarda en el navegador) |
| Preferencia Delivery / Recojo en local | Diálogo "¿Cómo lo disfrutamos?" |
| Especiales y promociones del día (`data/daily.php`), vencen 23:59 hora de Perú | Sección 04 · ESPECIALES Y PROMOCIONES (el plato vinculado se ve en 3D) |
| Panel admin: precios, promociones con composición de fotos | GESTIONAR › AGREGAR / EDITAR (porciones y precios) y OFERTAS DEL DÍA (composición de hasta 4 fotos) |
| Nosotros (fachada del local) | Sección 05 · NOSOTROS |
| Créditos de imágenes (`?creditos`) | Pie › INFORMACIÓN DEL SITIO y pie de foto en el visor |

Los platos 3D se modelan por código (sin archivos externos) en `src/scene/food/`:
`HongKongDishes.tsx` (saltados, tallarines, chaufa / arroz con mariscos, guisos y picantes, bisteck, apanados, filetes, pescado frito, ceviches, jaleas, chicharrones, combos, pulpo al olivo, sopas y chupes, sudados y parihuela, huancaína, papa rellena, ensaladas, tortillas, torrejas, tamal, sándwich), `Drinks.tsx` (jugos, tazas, jarras de 1 L, botellas con vaso, vinos, frozen y sours) y `parts.tsx` (arroz, papas, yuca, camote, choclo, sarza, huevo, plátano, limón, camarones, calamar, pulpo, frituras…). Cada plato elige su **presentación 3D**, **proteína** y **guarniciones** desde GESTIONAR, y los colores tiñen la escena.

Esta versión es solo front-end: la carta, la selección, las ofertas y los ajustes se guardan en `localStorage`. Las cuentas de usuario y MySQL del proyecto PHP no están incluidas.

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
- **Carta inicial**: los 97 productos de Hong Kong, con los 6 recomendados primero (Lomo saltado de res, Ceviche mixto, Arroz con mariscos, Jalea mixta, Tallarín saltado de pollo y Chaufa de pollo).
- **Fotos**: las fotos reales están en `public/hk/menu/`; para cambiar una, reemplaza el archivo manteniendo el nombre o súbela desde GESTIONAR › AGREGAR / EDITAR.
- **Import / Export**: el JSON exportado incluye `dishes` y `settings`. Al importar, cada plato se valida y los inválidos se descartan.
- **Calidad**: ULTRA activa dpr adaptativo [1, 2], sombras suaves, mesa reflectante, cristal con transmisión y bloom/viñeta/grano. ECO usa dpr 1 sin sombras ni post-procesado. En móviles y equipos de 4 núcleos o menos arranca en ECO.
- **Formularios**: la reserva valida los datos y muestra estado de carga y confirmación. Como no hay backend, guarda las solicitudes en `localStorage` (`hong-kong:reservas`). Para conectarla a un servidor real, sustituye el `setTimeout` de `ReservationModal.tsx` por tu llamada a la API.
