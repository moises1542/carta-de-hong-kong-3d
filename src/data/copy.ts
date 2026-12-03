/* Copy completo en pantalla — BRASA & SAL */

export const SECTIONS = [
  'FUEGO, TIEMPO Y ORIGEN',
  'LA CARTA EN 3D',
  'ANATOMÍA DEL PLATO',
  'ESTÁNDAR DE COCINA',
  'MESA PRIVADA',
  'PREGUNTAS FRECUENTES',
] as const

export const MENU_FOOTER = 'COCINA ABIERTA • INGREDIENTES FRESCOS • EXPERIENCIA DE MESA'

export const FAQ = [
  {
    q: '¿Puedo personalizar o actualizar los platos de la carta?',
    a: 'Sí. Desde el panel MANAGE puedes agregar nuevos platos, editar precios o notas, eliminar elementos o importar y exportar tu carta en JSON.',
  },
  {
    q: '¿Cómo funcionan las reservas para grupos o fechas especiales?',
    a: 'Haz clic en RESERVAR en la barra superior para indicar fecha, número de personas, ocasión y preferencias.',
  },
  {
    q: '¿Se consideran alergias o preferencias alimentarias?',
    a: 'Sí. Al solicitar tu reserva o consultar en sala, nuestro equipo adapta las opciones disponibles según el plato.',
  },
  {
    q: '¿Puedo girar e inspeccionar la escena 3D libremente?',
    a: 'Sí. Arrastra directamente sobre el modelo 3D en cualquier sección para rotarlo a tu gusto o cambia de plato para ver cómo se adapta el ambiente.',
  },
] as const

export const pad = (n: number) => String(n).padStart(2, '0')
