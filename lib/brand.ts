/** Commercial copy reconfirmed by the owner on 2026-10-13. Prices live in catalog.ts. */
export const BRAND = {
  name: "Tu Sudadera en Grupo",
  logo: "/brand/oso-tsg.jpg",
  instagram: "https://www.instagram.com/tusudaderaengrupo/",
  handle: "@tusudaderaengrupo",
  promise: "Vuestra historia, para llevarla puesta.",
  inclusions: "IVA, DTF en pecho hasta A5 y espalda hasta A3, nombre individual y envío conjunto a una dirección en Península incluidos.",
  delivery: "10–15 días laborables tras aprobar el diseño y completar el pago.",
  minimum: "La tarifa de grupo empieza en 5 unidades. Para 1–4 prendas, consúltanos.",
  shipping: "Envío conjunto a una dirección en Península incluido. Otros destinos o varios envíos se cotizan por separado.",
  approval: "Antes de producir, revisáis la maqueta y confirmáis diseño, cantidad y precio.",
} as const;

export const BRAND_FAQS = [
  { question: "¿Y si aún no sabemos cuántos somos o qué diseño queremos?", answer: "Puedes empezar con una consulta por WhatsApp. Indica una cantidad aproximada o déjala por confirmar. Os ayudaremos a concretar la prenda y la idea antes de preparar la propuesta." },
  { question: "¿Qué incluye el precio?", answer: `Sudadera Gildan 18500 o camiseta Gildan 2000 Ultra Cotton, tallas S–3XL. ${BRAND.inclusions} Los extras se muestran aparte; desde 100 unidades, presupuesto a medida.` },
  { question: "¿Cuánto tarda el pedido?", answer: `${BRAND.delivery} Indica la fecha de vuestro viaje o evento en la consulta para comprobar si llegamos a tiempo.` },
  { question: "¿Cuál es el pedido mínimo?", answer: BRAND.minimum },
  { question: "¿Podemos llevar nombres distintos?", answer: "Sí. El nombre individual está incluido en el precio base. En el primer contacto no necesitas recopilar los nombres ni los datos de todos los participantes." },
  { question: "¿Cómo elegimos las tallas y los colores?", answer: "Consultad la guía en centímetros del personalizador y comparadla con una prenda extendida. Podéis mezclar tallas. Si queréis varios colores, revisaremos el contraste del diseño y la disponibilidad antes de confirmar el pedido." },
  { question: "¿Qué acabados tienen suplemento?", answer: "Manga en DTF: +1 € por prenda. Bandera bordada en manga: +2 €. Coordenadas bordadas en pecho: +1 €. Los logos bordados se valoran según su complejidad." },
  { question: "¿Cuándo se paga?", answer: "La consulta inicial no abre ningún pago. Primero confirmamos la propuesta con el organizador. Los métodos y las condiciones de pago disponibles se indican al aprobar el pedido." },
  { question: "¿Dónde enviáis el pedido?", answer: BRAND.shipping },
  { question: "¿Qué hago si necesito corregir algo o hay una incidencia?", answer: "Contacta por WhatsApp o email con la referencia del pedido y explica qué ocurre. Revisaremos el caso contigo. Comprueba tallas, nombres y diseño antes de aprobar la producción." },
] as const;
