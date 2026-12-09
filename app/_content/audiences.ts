import { BRAND } from "@/lib/brand";

type AudienceKey = "generic" | "tshirts" | "schools" | "graduation" | "travel" | "clubs" | "teams";

export type AudiencePageData = {
  slug: string;
  label: string;
  title: string;
  titleAccent: string;
  metaDescription: string;
  lead: string;
  garmentKind?: "hoodie" | "tshirt";
  example: { color: string; design?: string };
  guideTitle: string;
  guide: { title: string; text: string }[];
  faq: { question: string; answer: string }[];
  related: AudienceKey[];
};

export const audiencePages: Record<AudienceKey, AudiencePageData> = {
  generic: {
    slug: "sudaderas-personalizadas",
    label: "Sudaderas personalizadas con capucha",
    title: "Sudaderas personalizadas",
    titleAccent: "con capucha.",
    metaDescription: "Compara precios por cantidad y medidas de la sudadera Gildan 18500. Prueba los colores, tu logo en el pecho y un diseño con nombres en la espalda.",
    lead: "La Gildan 18500 lleva capucha, cordones y bolsillo canguro. Elegid el color de vuestra sudadera y probad cómo quedan el logo del grupo en el pecho y los nombres en la espalda.",
    garmentKind: "hoodie",
    example: { color: "Granate" },
    guideTitle: "Cómo quedará el diseño en la sudadera",
    guide: [
      { title: "Un logo pequeño en el pecho", text: "Comprobad los trazos finos sobre el color elegido. La vista frontal sitúa el estampado por encima del bolsillo, con espacio alrededor de los cordones." },
      { title: "Nombres bajo la capucha", text: "La capucha cubre parte de la espalda. Girad la sudadera en la vista previa para comprobar que la primera línea del diseño queda a la vista." },
      { title: "Una talla para cada persona", text: "Medid en plano una sudadera que os quede bien. Comparad el ancho de axila a axila y el largo con la guía de este modelo antes de cerrar las tallas." },
    ],
    faq: [
      { question: "¿Qué tamaño de estampado incluye la sudadera?", answer: "La tarifa incluye impresión DTF en el pecho hasta A5 y en la espalda hasta A3. Podéis usar un logo más pequeño en el pecho y reservar la espalda para los nombres. Revisaréis el tamaño en la maqueta." },
      { question: "¿Podemos combinar tallas en un pedido?", answer: "Sí. La guía recoge las medidas de la S a la 3XL. Indicad la talla y el nombre individual que corresponde a cada sudadera al preparar el listado definitivo." },
      { question: "¿Cuánto cuesta añadir algo en la manga?", answer: "Encontraréis el suplemento por prenda en «Acabados con suplemento», junto a las tarifas del modelo. El precio de un logotipo bordado depende de su complejidad." },
    ],
    related: ["tshirts", "schools", "clubs"],
  },
  tshirts: {
    slug: "camisetas-personalizadas",
    label: "Camisetas personalizadas para grupos",
    title: "Camisetas personalizadas",
    titleAccent: "para grupos.",
    metaDescription: "Consulta precios y medidas de la camiseta Gildan 2000 Ultra Cotton para grupos. Personaliza pecho y espalda y calcula el importe según cuántas necesitáis.",
    lead: "Una camiseta de manga corta para los días de excursión, las fiestas del pueblo o un torneo. En la Gildan 2000 Ultra Cotton podéis combinar un escudo en el pecho con un diseño común en la espalda.",
    garmentKind: "tshirt",
    example: { color: "Azul cielo" },
    guideTitle: "Qué revisar al elegir vuestra camiseta",
    guide: [
      { title: "El ancho y el largo", text: "Extended una camiseta que ya uséis sin estirar la tela. Comparad sus medidas con la tabla de la Gildan 2000, incluso si ya tenéis una sudadera de la misma talla." },
      { title: "El contraste de la tinta", text: "En un diseño con nombres pequeños, probad la misma plantilla sobre dos colores de camiseta. Mirad qué combinación permite leer mejor el texto." },
      { title: "Camiseta o sudadera", text: "Si estáis eligiendo prenda para todo el grupo, en la página de precios podéis comparar los dos modelos para el mismo número de unidades, con IVA incluido." },
    ],
    faq: [
      { question: "¿La camiseta puede llevar un diseño diferente por delante y por detrás?", answer: "Sí. Podéis colocar un logo en el pecho y una composición con nombres o una ilustración en la espalda. La tarifa incluye pecho hasta A5, espalda hasta A3 y nombre individual." },
      { question: "¿Dónde vemos el precio si cambian las unidades?", answer: "La tabla de la camiseta indica el precio por unidad de cada tramo. La calculadora os permite variar la cantidad y ver el total orientativo antes de pedir la propuesta." },
      { question: "¿Podemos repartir las camisetas en varias sedes?", answer: BRAND.shipping },
    ],
    related: ["generic", "travel", "teams"],
  },
  schools: {
    slug: "sudaderas-colegios-institutos",
    label: "Sudaderas para colegios e institutos",
    title: "Sudaderas para",
    titleAccent: "colegios e institutos.",
    metaDescription: "Organiza las sudaderas de tu colegio o instituto. Prueba el escudo y los nombres, compara tallas y reúne varias clases en un pedido de grupo.",
    lead: "Una sudadera para 4.º de ESO, 2.º de Bachillerato o varias clases del centro. Podéis llevar el mismo escudo en el pecho y usar las letras de cada clase para organizar los nombres de la espalda.",
    example: { color: "Azul cielo", design: "x" },
    guideTitle: "Cómo organizar el pedido entre varias clases",
    guide: [
      { title: "Acordad qué comparte el centro", text: "Elegid el color de la prenda y el escudo que os autoriza a usar el centro. Si cada clase quiere una espalda distinta, indicad cuántas sudaderas lleva cada versión al consultar el precio." },
      { title: "Reunid las tallas por aula", text: "Una persona por clase puede recoger talla y nombre para la revisión final. Para la primera consulta basta con saber cuántas personas participarían aproximadamente." },
      { title: "Preparad la entrega en el centro", text: "Acordad quién recibe el paquete y dónde se repartirá. El precio incluye un envío conjunto a una dirección en Península." },
    ],
    faq: [
      { question: "¿Podemos usar nuestro propio escudo?", answer: "Sí. Si el centro os autoriza a usarlo, probad el archivo en la vista de pecho. Un logo con fondo transparente permite ver mejor el resultado sobre el color de la sudadera." },
      { question: "¿Cómo elegimos talla si hay alumnado de distintas edades?", answer: "Consultad la guía en centímetros del modelo, de la S a la 3XL, y comparadla con una prenda de cada alumno. Si necesitáis tallas infantiles o fuera de esa guía, indicadlo en la consulta." },
      { question: "¿Hace falta enviar ya los nombres de toda la clase?", answer: "Para valorar el pedido bastan el número aproximado de sudaderas, la idea y la fecha. Revisaréis después cómo se escribe cada nombre en el listado para producción." },
    ],
    related: ["graduation", "travel", "generic"],
  },
  graduation: {
    slug: "sudaderas-fin-de-curso",
    label: "Sudaderas de fin de curso y graduación",
    title: "Sudaderas de fin de curso",
    titleAccent: "con los nombres de la promoción.",
    metaDescription: "Diseña la sudadera de graduación con el año y los nombres de tu promoción. Prueba una letra o un número, revisa la lista y prepara el pedido para fin de curso.",
    lead: "¿Qué llevaríais en la espalda el día de la graduación? Probad una X con los nombres de la clase o un número que os represente. El pecho puede llevar las iniciales del centro o el logo de la promoción.",
    example: { color: "Azul marino", design: "number27" },
    guideTitle: "Un diseño en el que se reconozca toda la promoción",
    guide: [
      { title: "Elegid la forma de la espalda", text: "Mirad las plantillas de letra y número con unos cuantos nombres de prueba. Si queréis una cifra o un símbolo distinto de los disponibles, explicad la idea al pedir presupuesto." },
      { title: "Leed la lista en voz alta", text: "Comprobad tildes, apellidos compuestos y nombres repetidos. Si hay dos Lucías, acordad con ellas si quieren añadir una inicial antes de aprobar la maqueta." },
      { title: "Contad con el día de la foto", text: "Si la foto de la promoción es anterior al acto de graduación, indicad la primera fecha al consultar disponibilidad. Reservad también tiempo para repartir por tallas." },
    ],
    faq: [
      { question: "¿Cada alumno puede llevar su nombre aunque la espalda sea común?", answer: "Sí. Podéis llevar una composición común con los nombres de la promoción y añadir un nombre individual en cada prenda. El nombre individual forma parte de la tarifa base." },
      { question: "¿Podemos ver la composición antes de fabricarla?", answer: "Podéis probar las plantillas del catálogo en el personalizador. Antes de producir, revisáis la maqueta con la ortografía de los nombres, su posición y el año de la promoción." },
      { question: "¿Con qué margen debemos pedir para la graduación?", answer: `El plazo habitual es de ${BRAND.delivery} Sumad tiempo para escoger el diseño y reunir las tallas de la clase.` },
    ],
    related: ["schools", "travel", "generic"],
  },
  travel: {
    slug: "sudaderas-viaje-estudios",
    label: "Sudaderas para viajes de estudios",
    title: "Sudaderas para",
    titleAccent: "viajes de estudios.",
    metaDescription: "Prepara las sudaderas del viaje de estudios con destino, fecha y nombres de la clase. Calcula el presupuesto del grupo y planifica la entrega antes de salir.",
    lead: "El nombre del destino, las coordenadas del lugar donde os alojáis o la frase del viaje pueden ser el punto de partida. Empezad por la fecha de salida y la cantidad de viajeros para planear la entrega.",
    example: { color: "Azul petróleo", design: "x" },
    guideTitle: "Del destino al día de salida",
    guide: [
      { title: "Escoged un recuerdo del viaje", text: "Una frase corta o unas coordenadas caben bien en el pecho. En la espalda hay sitio para los nombres del grupo. Si preferís un mapa o un monumento, compartid la idea al pedir presupuesto." },
      { title: "Calculad con el grupo que viaja", text: "Si aún faltan confirmaciones, probad dos cantidades en el selector de precios. Veréis cuánto cambiaría el importe por viajero si se apunta más gente." },
      { title: "Fijad el reparto antes de salir", text: "Indicad cuándo queréis entregar las sudaderas a la clase, además de la fecha del viaje. Una dirección de recepción en el centro facilita comprobar las tallas antes de hacer las maletas." },
    ],
    faq: [
      { question: "¿Las coordenadas se pueden bordar?", answer: "Sí. Las coordenadas bordadas en el pecho son un extra con suplemento por prenda. Podéis comparar ese acabado con la impresión en la ficha de la sudadera." },
      { question: "¿Cuándo empieza a contar el plazo del viaje?", answer: `El plazo habitual del pedido es de ${BRAND.delivery} Al hacer la consulta, indicad el día en que necesitáis tener las prendas para repartirlas.` },
      { question: "¿Se puede enviar directamente al alojamiento?", answer: `${BRAND.shipping} Si pensáis recibirlo en el alojamiento, comprobad primero las fechas y quién podrá hacerse cargo del paquete.` },
    ],
    related: ["graduation", "schools", "tshirts"],
  },
  clubs: {
    slug: "sudaderas-penas",
    label: "Sudaderas personalizadas para peñas",
    title: "Sudaderas para peñas",
    titleAccent: "y fiestas del pueblo.",
    metaDescription: "Prepara las sudaderas de tu peña para las fiestas del pueblo. Prueba una ilustración, añade el mote de cada persona y calcula el precio antes del pregón.",
    lead: "El dibujo de la peña en la espalda, el emblema en el pecho y el mote de cada persona. Probad una ilustración sobre vuestro color y fijad el reparto para que todo el grupo llegue al pregón con su sudadera.",
    example: { color: "Verde botella", design: "colegas" },
    guideTitle: "Qué decidir en la peña antes del pregón",
    guide: [
      { title: "Empezad por el emblema", text: "Si el dibujo de la peña tiene detalles pequeños, probadlo en el pecho y valorad reservar la versión completa para la espalda. También podéis partir de las ilustraciones de fiestas del catálogo." },
      { title: "Recoged los motes tal como se usan", text: "Pedid a cada peñista que confirme cómo quiere que se lea su nombre o mote. Poned la talla en la misma línea para facilitar el reparto en el local." },
      { title: "Contad los últimos fichajes", text: "Antes de cerrar la lista, preguntad a quienes se incorporan este año. La cantidad final determina el tramo de precio de la sudadera." },
    ],
    faq: [
      { question: "¿Podemos usar el logo que lleva nuestra peña cada año?", answer: "Sí. Probad vuestro logo en el pecho y decidid si queréis acompañarlo con una ilustración de espalda. Si solo conserváis una foto del dibujo, comentadlo al preparar la propuesta." },
      { question: "¿Podemos cambiar el nombre del pueblo en una ilustración?", answer: "Elegid la ilustración que más se acerque a vuestra idea e indicad el cambio al pedir presupuesto. Revisaremos con vosotros la adaptación en la maqueta." },
      { question: "¿Y si necesitamos más sudaderas después de fiestas?", answer: "Indicad la cantidad nueva y qué diseño queréis repetir. Confirmaremos el color disponible y el precio correspondiente a ese nuevo pedido." },
    ],
    related: ["teams", "tshirts", "generic"],
  },
  teams: {
    slug: "sudaderas-equipos-clubes",
    label: "Sudaderas para equipos y clubes",
    title: "Sudaderas para",
    titleAccent: "equipos y clubes.",
    metaDescription: "Crea la sudadera de tu club para desplazamientos y torneos. Prueba el escudo y un número en la espalda, reúne tallas de plantilla y técnicos y compara precios.",
    lead: "Para salir juntos al torneo, viajar con la cantera o acompañar al equipo desde la grada. Elegid el color del club y comprobad cómo se leen el escudo, el número y el nombre sobre la sudadera.",
    example: { color: "Negro", design: "number10" },
    guideTitle: "Cómo preparar las sudaderas del club",
    guide: [
      { title: "Revisad escudos y patrocinadores", text: "Reunid los archivos que el club puede utilizar. Probad el escudo en el pecho y comentad las ubicaciones de patrocinadores para que se valoren en la propuesta." },
      { title: "Agrupad por categoría", text: "Separad cantera, plantilla y cuerpo técnico al recoger las tallas. Si cada sección quiere una espalda distinta, anotad las unidades correspondientes a cada diseño." },
      { title: "Coordinad el estreno", text: "Para un torneo fuera de casa, indicad el día del desplazamiento. Acordad con la persona delegada una fecha anterior para repartir cada prenda a su titular." },
    ],
    faq: [
      { question: "¿Para qué tipo de uso es la sudadera del club?", answer: "La Gildan 18500 es una sudadera con capucha y bolsillo delantero para vestir en concentraciones, desplazamientos o en la grada. La guía muestra las medidas del modelo para elegir la talla." },
      { question: "¿Podemos llevar dorsales distintos para cada integrante?", answer: "Podéis probar una plantilla de número en la espalda. Si cada integrante necesita un dorsal distinto, indicadlo al pedir presupuesto para confirmar la composición y el importe. El nombre individual sí está incluido." },
      { question: "¿El bordado del escudo tiene un precio cerrado?", answer: "El bordado del logotipo se valora según el tamaño y la complejidad del escudo. Adjuntad el archivo en la consulta para que podamos revisar el acabado." },
    ],
    related: ["tshirts", "clubs", "generic"],
  },
};

export const audiencePageList = Object.values(audiencePages);
