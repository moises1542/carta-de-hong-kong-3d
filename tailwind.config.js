/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      screens: {
        // `wide`: mismo criterio que la cámara 3D (encuadre apaisado). En vertical (móvil y
        // tablet de pie) las escenas usan el diseño apilado: plato arriba, texto abajo.
        wide: { raw: '(min-aspect-ratio: 11/10) and (min-width: 900px)' },
        // pantallas bajas (portátiles 1366×768 y móviles con barras): se usa como `short:hidden`
        short: { raw: '(max-height: 800px)' },
        // móviles con poca altura útil (barras del navegador visibles)
        tiny: { raw: '(max-height: 720px) and (max-width: 899px)' },
        // puntero táctil
        coarse: { raw: '(pointer: coarse)' },
      },
      colors: {
        ink: '#090807',
        coal: '#14110f',
        smoke: '#1d1916',
        bone: '#efe7dc',
        ash: '#a39b91',
        ember: '#f4a261',
      },
      fontFamily: {
        display: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        grotesk: ['"Space Grotesk"', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      opacity: { 12: '0.12', 7: '0.07' },
      letterSpacing: {
        label: '0.22em',
      },
    },
  },
  plugins: [],
}
