/* Textos en pantalla — RESTAURANTE HONG KONG */

export const SECTIONS = [
  'HONG KONG, A TU MESA',
  'LA CARTA EN 3D',
  'ANATOMÍA DEL PLATO',
  'ESPECIALES Y PROMOCIONES',
  'NOSOTROS',
  'PREGUNTAS FRECUENTES',
] as const

export const MENU_FOOTER = 'DESAYUNOS • COCINA CRIOLLA • ESPECIALIDADES DEL MAR'

export const FAQ = [
  {
    q: '¿Puedo hacer mi pedido desde la página?',
    a: 'Puedes armar tu selección con cantidades y porciones, y elegir delivery o recojo en local. Es una demostración: la selección se guarda en tu navegador y todavía no se envía al restaurante ni genera cobros.',
  },
  {
    q: '¿Qué significan las porciones Personal y Familiar?',
    a: 'Los ceviches y las jaleas se sirven en porción personal o familiar. Elige la porción en la ficha del plato antes de pulsar AGREGAR; el precio cambia según la porción.',
  },
  {
    q: '¿Los platos en 3D y las fotos son los reales?',
    a: 'Los modelos 3D se generan por código para que puedas girar cada plato, y a su costado ves una fotografía referencial. Pulsa VER EN DETALLE para acercar la foto.',
  },
  {
    q: '¿Dónde veo los especiales y promociones del día?',
    a: 'En la sección ESPECIALES Y PROMOCIONES. Las publicaciones se muestran en su fecha y vencen a las 23:59, hora de Perú.',
  },
  {
    q: '¿Se pueden actualizar los precios y la carta?',
    a: 'Sí. Desde GESTIONAR puedes editar precios y porciones, agregar o quitar platos, publicar especiales y promociones, y exportar o importar la carta en JSON.',
  },
  {
    q: '¿Puedo girar e inspeccionar los platos?',
    a: 'Sí. Arrastra sobre el plato 3D en cualquier sección para rotarlo, o cambia de plato desde la carta para ver cómo se adapta el ambiente.',
  },
] as const

export const pad = (n: number) => String(n).padStart(2, '0')
