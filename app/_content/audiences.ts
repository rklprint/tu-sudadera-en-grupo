export type AudienceBenefit = {
  title: string;
  text: string;
};

export type AudienceIdea = {
  title: string;
  text: string;
};

export type AudienceFaq = {
  question: string;
  answer: string;
};

export type AudiencePageData = {
  slug: string;
  label: string;
  shortLabel: string;
  title: string;
  titleAccent: string;
  metaDescription: string;
  eyebrow: string;
  lead: string;
  groupType: string;
  quoteDesign: string;
  hoodieTop: string;
  hoodieMain: string;
  accent: string;
  garment: string;
  print: string;
  garmentKind?: "hoodie" | "tshirt";
  introTitle: string;
  intro: string[];
  benefits: AudienceBenefit[];
  ideasTitle: string;
  ideasIntro: string;
  ideas: AudienceIdea[];
  faq: AudienceFaq[];
};

export const audiencePages: Record<string, AudiencePageData> = {
  generic: {
    slug: "sudaderas-personalizadas",
    label: "Sudaderas personalizadas para grupos",
    shortLabel: "Sudaderas personalizadas",
    title: "Sudaderas personalizadas",
    titleAccent: "para vuestro grupo.",
    metaDescription: "Sudaderas personalizadas para grupos con nueve colores, nombre individual, precios con IVA y maqueta revisada. Prueba tu idea y solicita una propuesta.",
    eyebrow: "Sudaderas · Diseño · Pedido colectivo",
    lead: "Una prenda común con el nombre de cada persona. Probad la combinación de colores y diseño y os ayudamos a concretar las tallas, los acabados y la cantidad.",
    groupType: "Otro",
    quoteDesign: "Sudadera personalizada para grupo",
    hoodieTop: "VUESTRO",
    hoodieMain: "GRUPO",
    accent: "#9ed8f4",
    garment: "#14223e",
    print: "#9ed8f4",
    introTitle: "Precios visibles y un proceso pensado para pedidos colectivos.",
    intro: [
      "El precio base publicado incluye la sudadera Gildan 18500, impresión DTF a todo color en pecho hasta A5 y espalda hasta A3, nombre individual, IVA y un único envío del pedido completo a Península. Los extras con precio cerrado se suman por prenda; los bordados de logotipo se revisan según complejidad.",
      "Primero revisamos vuestra idea. El presupuesto final se calcula con la cantidad y los acabados confirmados; antes de producir aprobáis la maqueta, las tallas y el precio.",
    ],
    benefits: [
      { title: "Precio desde el principio", text: "Publicamos los tramos reales y explicamos exactamente qué incluye cada importe, con IVA incluido." },
      { title: "Un nombre por persona", text: "Podéis mezclar tallas y poner un nombre distinto en cada prenda. Revisaremos el listado con quien organice el pedido." },
      { title: "Maqueta revisada", text: "Probad una plantilla o vuestro logo en el personalizador. Si tenéis un boceto de espalda, podéis comentarlo por WhatsApp." },
      { title: "Propuesta revisada", text: "Os explicamos el precio y las condiciones de pago al confirmar la propuesta. La consulta inicial no abre ningún cobro." },
    ],
    ideasTitle: "Una base común, una identidad propia",
    ideasIntro: "El diseño puede ser sencillo y reconocible o convertirse en una ilustración exclusiva. Lo importante es que represente al grupo y siga funcionando sobre la prenda.",
    ideas: [
      { title: "Nombres dentro del diseño", text: "Composiciones con iniciales, listas o formas construidas con los integrantes del grupo." },
      { title: "Pueblo, viaje o evento", text: "Coordenadas, monumentos, fechas y símbolos convertidos en una pieza visual coherente." },
      { title: "Logo y detalles", text: "DTF a todo color para zonas grandes y bordado cuando el tamaño y la complejidad lo permiten." },
      { title: "Personalización individual", text: "Nombre, mote, dorsal, bandera o coordenadas diferentes en cada prenda." },
    ],
    faq: [
      { question: "¿Qué incluye exactamente el precio base?", answer: "La Gildan 18500, DTF a todo color en pecho hasta A5 y espalda hasta A3, nombre individual, diseño y revisión, IVA y un envío conjunto a Península." },
      { question: "¿Se puede pedir desde una unidad?", answer: "Sí. La tabla de grupos se muestra desde 5 unidades; para 1 a 4 prendas se solicita precio directamente por WhatsApp." },
      { question: "¿Podemos mezclar tallas?", answer: "Sí, de la S a la 3XL al mismo precio dentro del modelo publicado." },
      { question: "¿Cuándo se paga?", answer: "Primero se confirma la propuesta con el organizador. Los métodos y condiciones de pago se indican al aprobar el pedido." },
      { question: "¿Cuánto tarda el pedido?", answer: "El plazo habitual es de 10 a 15 días laborables tras aprobar el diseño y completar el pago." },
    ],
  },
  travel: {
    slug: "sudaderas-viaje-estudios",
    label: "Sudaderas para viajes de estudios",
    shortLabel: "Viajes de estudios",
    title: "Sudaderas para",
    titleAccent: "viajes de estudios.",
    metaDescription: "Sudaderas para viajes de estudios con el destino, el año y los nombres de la promoción. Prueba el diseño y consulta el plazo para la fecha de vuestro viaje.",
    eyebrow: "Viajes · Destinos · Promociones",
    lead: "El viaje empieza mucho antes de subir al autobús. Reunimos destino, fecha, promoción y nombres en una sudadera que identifica al grupo y revisamos contigo las tallas y la fecha que necesitáis.",
    groupType: "Viaje o evento",
    quoteDesign: "Diseño para viaje de estudios",
    hoodieTop: "ROMA",
    hoodieMain: "26",
    accent: "#e6ff58",
    garment: "#753247",
    print: "#f7f3e9",
    introTitle: "Todo el recuerdo del viaje, sin una hoja de cálculo imposible.",
    intro: ["Empezamos por el destino, la fecha y la cantidad aproximada. No hace falta recopilar todos los nombres en el primer contacto; confirmaremos el listado y las tallas al revisar la propuesta.", "El diseño puede partir del destino, una ruta, un monumento, coordenadas o una broma de la promoción. Antes de cobrar, comprobamos la maqueta y la fecha de entrega."],
    benefits: [
      { title: "Destino convertido en diseño", text: "Mapas, ciudades, rutas y símbolos se adaptan para imprimir con buena legibilidad." },
      { title: "Nombres y tallas individuales", text: "Podéis combinar tallas y añadir el nombre individual de cada viajero." },
      { title: "Fecha revisada", text: "Comprobamos la fecha que necesitáis antes de confirmar la propuesta. Conviene organizarlo con margen." },
      { title: "Un único envío", text: "El pedido completo se entrega a la dirección del organizador; Península está incluida." },
    ],
    ideasTitle: "El destino es el principio, no toda la historia",
    ideasIntro: "Combinad el lugar con el año y las personas que lo hacen memorable.",
    ideas: [
      { title: "Ruta ilustrada", text: "Paradas, iconos y fechas en una composición de espalda." },
      { title: "Sello de destino", text: "Una versión limpia, fácil de llevar y reconocible." },
      { title: "Coordenadas", text: "El lugar destacado en pecho o manga, estampado o bordado." },
      { title: "Lista de viajeros", text: "Nombres integrados en el diseño común o personalizados por prenda." },
    ],
    faq: [
      { question: "¿Podemos incluir todos los nombres?", answer: "Sí. Ajustamos la composición al número de participantes para conservar la legibilidad." },
      { question: "¿Qué fecha debemos indicar?", answer: "La fecha real en la que necesitáis tener las prendas, no la fecha de salida del pedido." },
      { question: "¿Qué necesitamos para empezar?", answer: "El destino, la fecha del viaje y una cantidad aproximada. Si aún falta algún dato, podéis consultar igualmente." },
      { question: "¿Se pueden añadir banderas?", answer: "Sí. La bandera estampada en manga suma 1 € y la bordada 2 € por prenda." },
      { question: "¿Cuál es el plazo habitual?", answer: "De 10 a 15 días laborables tras aprobar el diseño y completar el pago. Indicad la fecha del viaje para que podamos confirmarla." },
    ],
  },
  tshirts: {
    slug: "camisetas-personalizadas",
    label: "Camisetas personalizadas para grupos",
    shortLabel: "Camisetas personalizadas",
    title: "Camisetas personalizadas",
    titleAccent: "para grupos.",
    metaDescription: "Camisetas Gildan 2000 para grupos, peñas y eventos. Nueve colores, tallas S–3XL y DTF en pecho y espalda. Prueba el diseño y consulta el presupuesto.",
    eyebrow: "Camisetas · Grupos · Eventos",
    lead: "Una camiseta de manga corta para compartir los colores de vuestra peña, clase o equipo. Elegid el estampado de la espalda y añadid un nombre en el pecho.",
    groupType: "Otro",
    quoteDesign: "Diseño para camiseta de grupo",
    hoodieTop: "VUESTRO",
    hoodieMain: "DISEÑO",
    accent: "#ff554b",
    garment: "#f2f1ed",
    print: "#14223e",
    garmentKind: "tshirt",
    introTitle: "La misma organización de grupo, en una prenda más ligera.",
    intro: ["Probad en la espalda un dorsal con los nombres del equipo o una ilustración de vuestras fiestas. Podéis cambiar el color del estampado sobre la camiseta para ver qué combinación se lee mejor.", "Para escoger la talla de la Gildan 2000 Ultra Cotton, comparad la tabla en centímetros con una camiseta que ya os quede bien. Medidla en plano de axila a axila y del hombro al bajo."],
    benefits: [
      { title: "Diseño a todo color", text: "El DTF permite reproducir ilustraciones, fotografías, escudos y degradados." },
      { title: "Tallas por persona", text: "Podéis mezclar tallas de la S a la 3XL. Consultad la guía en centímetros para elegirlas." },
      { title: "Para peñas y eventos", text: "Una opción ligera para fiestas, viajes, asociaciones, equipos y despedidas." },
      { title: "Precio por cantidad", text: "La tarifa depende de cuántas camisetas pidáis en total. Podéis probar distintas cantidades y ver el importe por persona en el personalizador." },
    ],
    ideasTitle: "Camisetas que siguen pareciendo vuestras",
    ideasIntro: "Adaptamos la composición a la caída y proporciones de la camiseta, no reducimos sin más un diseño de sudadera.",
    ideas: [
      { title: "Espalda protagonista", text: "Ilustración grande o listado del grupo con detalle delantero." },
      { title: "Logo limpio", text: "Identidad sencilla para asociaciones, equipos y eventos." },
      { title: "Nombre y número", text: "Personalización individual para equipos, promociones o despedidas." },
      { title: "Diseño de fiesta", text: "Color, frase y símbolos del evento combinados en una pieza propia." },
    ],
    faq: [
      { question: "¿Qué modelo de camiseta utilizáis?", answer: "Utilizamos Gildan 2000 Ultra Cotton, con guía de medidas en centímetros y tallas S–3XL en el catálogo. Confirmamos disponibilidad antes de producir." },
      { question: "¿Puedo solicitarla ya?", answer: "Sí, podéis enviar la idea y la cantidad; confirmaremos disponibilidad y precio final antes de cualquier pago." },
      { question: "¿Se pueden mezclar tallas?", answer: "Sí, cada persona elige su talla entre las disponibles del modelo Gildan 2000." },
      { question: "¿Aceptáis diseños propios?", answer: "Sí. Para probar un logo en el pecho, cargad un PNG, JPG o WebP de hasta 5 MB. Si tenéis una ilustración para la espalda o un archivo de imprenta, escribidnos para revisarlo." },
      { question: "¿Puedo consultar sin saber la cantidad?", answer: "Sí. Indica una cifra aproximada o déjala por confirmar; concretaremos cantidad y precio antes de aprobar el pedido." },
    ],
  },
  schools: {
    slug: "sudaderas-colegios-institutos",
    label: "Sudaderas para colegios e institutos",
    shortLabel: "Colegios e institutos",
    title: "Sudaderas personalizadas",
    titleAccent: "para colegios e institutos.",
    metaDescription:
      "Sudaderas para colegios e institutos con nombres y colores de vuestra clase. Explora la X de promoción, prueba el diseño y consulta tallas y presupuesto.",
    eyebrow: "Colegios · Institutos · Clases",
    lead:
      "Convertid vuestro curso, promoción o viaje de estudios en una sudadera que todos quieran seguir usando. Os ayudamos con el diseño, organizamos tallas y nombres y revisamos la maqueta con la persona que organiza el pedido.",
    groupType: "Colegio o instituto",
    quoteDesign: "Diseño para colegio o instituto",
    hoodieTop: "PROMO 26",
    hoodieMain: "X",
    accent: "#9ed8f4",
    garment: "#14223e",
    print: "#9ed8f4",
    introTitle: "Organizar a toda la clase sin convertirlo en otro examen.",
    intro: [
      "Una sudadera de clase reúne muchas decisiones: diseño, nombres, tallas y fecha. Empezamos con la persona organizadora y dejamos esos detalles confirmados en una propuesta antes de producir.",
      "Podéis probar una plantilla en el personalizador o enviarnos vuestro boceto por WhatsApp. Revisamos juntos el diseño, las cantidades y el precio antes de producir.",
    ],
    benefits: [
      {
        title: "Nombre y talla de cada persona",
        text: "Cada alumno puede indicar su talla, nombre, mote o dorsal manteniendo el diseño común de la clase.",
      },
      {
        title: "Diseño revisado antes de producir",
        text: "Comprobamos composición, contraste y colocaciones y os enseñamos cómo quedará la prenda.",
      },
      {
        title: "Condiciones claras",
        text: "La cantidad, el precio, los acabados y la forma de pago se confirman con el organizador al aprobar la propuesta.",
      },
      {
        title: "Envío conjunto a toda España",
        text: "Enviamos el pedido completo a la dirección acordada con el organizador. El envío conjunto a Península está incluido.",
      },
    ],
    ideasTitle: "Diseños que hablan de vuestra clase",
    ideasIntro:
      "La mejor sudadera no parece publicidad del centro: parece la identidad de vuestra promoción. Estas son rutas de diseño, no modelos cerrados.",
    ideas: [
      {
        title: "La X con todos los nombres",
        text: "Una composición visual que reúne a toda la clase y deja el año como protagonista.",
      },
      {
        title: "Estilo college",
        text: "Nombre del centro, curso y promoción con una estética universitaria limpia y fácil de llevar.",
      },
      {
        title: "El lugar que compartís",
        text: "Coordenadas, fachada, monumentos o símbolos de la localidad convertidos en ilustración.",
      },
      {
        title: "La broma que solo entendéis",
        text: "Una frase, un profesor mítico o un recuerdo del viaje reinterpretado para que funcione como diseño.",
      },
    ],
    faq: [
      {
        question: "¿Cuál es el pedido mínimo para una clase?",
        answer:
          "La tarifa para grupos empieza en 5 unidades. Para pedidos de 1 a 4 sudaderas, contactad directamente por WhatsApp.",
      },
      {
        question: "¿Podemos pedir tallas diferentes?",
        answer:
          "Sí. Cada persona puede escoger su talla dentro de las disponibles para el modelo elegido.",
      },
      {
        question: "¿Tenemos que enviar ya los datos de todos los alumnos?",
        answer:
          "No. Para la primera consulta basta con el contacto de quien organiza y una idea del pedido. El listado de nombres y tallas se revisará más adelante.",
      },
      {
        question: "¿Podéis ayudarnos si no sabemos diseñar?",
        answer:
          "Sí. Podéis enviarnos referencias, dibujos o una idea y prepararemos una propuesta que podáis revisar antes de producir.",
      },
      {
        question: "¿Podemos utilizar el escudo del colegio?",
        answer:
          "Podemos incorporarlo si el grupo o el centro dispone del archivo y de la autorización necesaria para utilizarlo.",
      },
    ],
  },
  clubs: {
    slug: "sudaderas-penas",
    label: "Sudaderas personalizadas para peñas",
    shortLabel: "Peñas y fiestas",
    title: "Sudaderas personalizadas",
    titleAccent: "para peñas y fiestas.",
    metaDescription:
      "Sudaderas para peñas y fiestas con vuestro nombre, emblema o ilustración. Colores, estampación y opciones de bordado para preparar una propuesta de grupo.",
    eyebrow: "Peñas · Fiestas · Grupos de amigos",
    lead:
      "Una peña necesita algo más que un logo pegado en una sudadera. Creamos una identidad que represente al grupo, pueda volver cada año y funcione igual de bien en una fiesta que durante todo el invierno.",
    groupType: "Peña o fiestas",
    quoteDesign: "Diseño para peña o fiestas",
    hoodieTop: "LA PEÑA",
    hoodieMain: "10",
    accent: "#e6ff58",
    garment: "#174f42",
    print: "#e6ff58",
    introTitle: "Vuestra peña ya tiene historia. La sudadera tiene que estar a la altura.",
    intro: [
      "El nombre puede ser el punto de partida, pero el diseño puede integrar una mascota, un aniversario, un símbolo del pueblo, una frase o todo aquello que solo entiende vuestro grupo. Nuestro trabajo es ordenar esas ideas para que la prenda siga viéndose bien.",
      "Podéis combinar un diseño principal en la espalda con nombre, coordenadas o logotipo en el pecho y añadir una bandera estampada o bordada en la manga. Antes de producir, revisáis la propuesta completa.",
    ],
    benefits: [
      {
        title: "Diseño propio, no genérico",
        text: "Partimos del nombre, la historia y los símbolos de la peña para construir una identidad reconocible.",
      },
      {
        title: "Estampación y bordado",
        text: "Elegimos la técnica según el tamaño, el detalle y el acabado que buscáis para cada zona.",
      },
      {
        title: "Personalización individual",
        text: "Nombres, motes, cargos o dorsales pueden cambiar en cada prenda sin perder el diseño de grupo.",
      },
      {
        title: "Pedido organizado",
        text: "El organizador reúne las cantidades y tallas y revisa con el equipo cómo se abonará el pedido aprobado.",
      },
    ],
    ideasTitle: "De vuestro nombre a una identidad completa",
    ideasIntro:
      "No hay dos peñas iguales. Por eso trabajamos con rutas visuales que se adaptan a vuestra historia y no con un catálogo de logos repetidos.",
    ideas: [
      {
        title: "Mascota y aniversario",
        text: "Un emblema que puede actualizarse cada temporada sin perder la identidad del grupo.",
      },
      {
        title: "Orgullo de pueblo",
        text: "Monumentos, calles, coordenadas y símbolos locales unidos en una composición propia.",
      },
      {
        title: "Collage de recuerdos",
        text: "Fechas, lugares y bromas internas organizados como un diseño que solo podría ser vuestro.",
      },
      {
        title: "Sello limpio y ponible",
        text: "Una opción más sobria para llevar durante todo el año, con el nombre o iniciales de la peña.",
      },
    ],
    faq: [
      {
        question: "¿Podemos crear el diseño desde cero?",
        answer:
          "Sí. Nos contáis la historia de la peña, enviáis referencias y preparamos una propuesta para revisarla juntos.",
      },
      {
        question: "¿Se puede bordar el logo o la bandera?",
        answer:
          "Sí, cuando el tamaño y el nivel de detalle lo permiten. Os aconsejaremos entre bordado y estampación según el resultado buscado.",
      },
      {
        question: "¿Cada miembro puede llevar un mote diferente?",
        answer:
          "Sí. Los nombres, motes, dorsales o cargos pueden personalizarse individualmente.",
      },
      {
        question: "¿Cómo confirmamos el pedido de la peña?",
        answer:
          "Revisamos la idea con quien organiza y confirmamos diseño, cantidad, tallas, precio y condiciones de pago antes de producir.",
      },
      {
        question: "¿Qué hacemos si tenemos una fecha de fiestas?",
        answer:
          "Indicadla en la solicitud. Revisaremos la viabilidad y acordaremos la fecha antes de confirmar el pedido; conviene empezar con margen.",
      },
    ],
  },
  graduation: {
    slug: "sudaderas-fin-de-curso",
    label: "Sudaderas de fin de curso y promociones",
    shortLabel: "Fin de curso",
    title: "Sudaderas de fin de curso",
    titleAccent: "para vuestra promoción.",
    metaDescription:
      "Sudaderas de fin de curso para ESO, Bachillerato y universidad. X o número de promoción con nombres y año, nueve colores y maqueta antes de producir.",
    eyebrow: "Fin de curso · Promociones · Universidad",
    lead:
      "El curso termina, pero la sudadera se queda. Diseñamos una prenda para vuestra promoción con nombres, año y detalles personales, y os ayudamos a organizar el pedido sin que una sola persona tenga que perseguir al resto.",
    groupType: "Universidad o promoción",
    quoteDesign: "Diseño de fin de curso o promoción",
    hoodieTop: "PROMO",
    hoodieMain: "26",
    accent: "#ff554b",
    garment: "#753247",
    print: "#f7f3e9",
    introTitle: "Un recuerdo de promoción que apetezca llevar después de graduarse.",
    intro: [
      "Las sudaderas de fin de curso funcionan mejor cuando el año es visible, pero no lo ocupa todo. Podemos integrar los nombres de la clase, una frase, la especialidad, la ciudad o algún detalle del viaje para conseguir un diseño con significado y que siga siendo ponible.",
      "El organizador nos cuenta la idea y recibe una propuesta. Revisamos los nombres, el año y el reparto de tallas antes de aprobar la maqueta y el precio del pedido.",
    ],
    benefits: [
      {
        title: "Todos los nombres bien organizados",
        text: "Reunimos la lista dentro del diseño o personalizamos cada prenda sin mezclar datos ni tallas.",
      },
      {
        title: "Año y promoción con estilo",
        text: "Adaptamos números, tipografías y composición para que el recuerdo no parezca una plantilla genérica.",
      },
      {
        title: "Maqueta antes de pagar",
        text: "El grupo ve el aspecto final y puede revisar los detalles antes de que se abra el pedido.",
      },
      {
        title: "Una persona de contacto",
        text: "Mantenemos la propuesta y sus cambios coordinados con quien organiza el pedido.",
      },
    ],
    ideasTitle: "El año importa. Vuestra historia, todavía más.",
    ideasIntro:
      "Podéis partir del número de la promoción y llevarlo hacia un estilo universitario, una ilustración o una composición con todos los nombres.",
    ideas: [
      {
        title: "Número de promoción",
        text: "El 26 o el año completo como elemento central, acompañado por el nombre del curso.",
      },
      {
        title: "Todos dentro del diseño",
        text: "Nombres distribuidos en una X, una cifra o una forma creada expresamente para el grupo.",
      },
      {
        title: "Viaje y coordenadas",
        text: "Destino, fecha y símbolos del viaje de estudios convertidos en una composición gráfica.",
      },
      {
        title: "Carrera o especialidad",
        text: "Referencias a la formación y códigos que solo reconoce vuestra promoción, sin perder legibilidad.",
      },
    ],
    faq: [
      {
        question: "¿Podemos incluir todos los nombres de la promoción?",
        answer:
          "Sí. Revisaremos la cantidad de nombres y la composición para que todos sean legibles en el tamaño final.",
      },
      {
        question: "¿Podemos poner un nombre diferente en cada pecho?",
        answer:
          "Sí. Cada prenda puede llevar nombre, mote o iniciales individuales además del diseño común.",
      },
      {
        question: "¿Cuándo deberíamos pedirlas?",
        answer:
          "Cuanto antes tengáis una fecha, mejor. Indicadla en el presupuesto y confirmaremos la viabilidad antes de abrir el pedido.",
      },
      {
        question: "¿Cuándo hay que cerrar los nombres?",
        answer:
          "No hacen falta para la consulta inicial. Antes de producir tendréis que revisar y aprobar el listado completo junto a la maqueta.",
      },
      {
        question: "¿Hacéis envíos a toda España?",
        answer:
          "Sí. El envío conjunto a Península está incluido. Para Canarias, Baleares y otros países preparamos una cotización específica.",
      },
    ],
  },
  teams: {
    slug: "sudaderas-equipos-clubes",
    label: "Sudaderas para equipos y clubes",
    shortLabel: "Equipos y clubes",
    title: "Sudaderas personalizadas",
    titleAccent: "para equipos y clubes.",
    metaDescription:
      "Sudaderas para equipos y clubes con escudo, nombres y dorsales. Prueba colores y logo en el personalizador y consulta estampación, bordado y precio de grupo.",
    eyebrow: "Equipos · Clubes · Asociaciones",
    lead:
      "Llevad la identidad del equipo fuera del terreno de juego. Creamos sudaderas para jugadores, cuerpo técnico y afición con el mismo diseño común y las personalizaciones que necesita cada persona.",
    groupType: "Equipo o club",
    quoteDesign: "Diseño para equipo o club",
    hoodieTop: "EQUIPO",
    hoodieMain: "27",
    accent: "#9ed8f4",
    garment: "#202124",
    print: "#9ed8f4",
    introTitle: "Una imagen de equipo coherente, aunque cada prenda sea personal.",
    intro: [
      "El escudo, los colores y el nombre del club deben mantenerse reconocibles; el nombre, dorsal o función puede cambiar en cada sudadera. Organizamos ambas capas para que la identidad común no se pierda y la preparación del pedido sea sencilla.",
      "Podemos estudiar bordado para el escudo o detalles pequeños y estampación para composiciones grandes, patrocinadores o diseños de espalda. Siempre confirmamos la técnica y el aspecto antes de producir.",
    ],
    benefits: [
      {
        title: "Escudo y colores respetados",
        text: "Revisamos los archivos y el contraste sobre la prenda para mantener una imagen coherente del club.",
      },
      {
        title: "Nombres, dorsales y funciones",
        text: "Jugadores, entrenadores y staff pueden llevar identificaciones diferentes dentro del mismo pedido.",
      },
      {
        title: "Bordado o estampación",
        text: "Elegimos el acabado adecuado para el escudo, el pecho, la espalda, las mangas o los patrocinadores.",
      },
      {
        title: "Tallas revisadas",
        text: "La guía en centímetros ayuda a comparar las tallas. Confirmamos el reparto completo con quien organiza antes de producir.",
      },
    ],
    ideasTitle: "Del escudo a una prenda que une al equipo",
    ideasIntro:
      "La sudadera puede ser equipación de representación, prenda para desplazamientos o parte de la comunidad del club. El diseño se adapta a ese uso.",
    ideas: [
      {
        title: "Escudo limpio en el pecho",
        text: "Una solución reconocible y versátil, con nombre o dorsal individual en otra zona.",
      },
      {
        title: "Espalda de plantilla",
        text: "Composición con el nombre del equipo, temporada y lista de jugadores o categorías.",
      },
      {
        title: "Mascota o símbolo",
        text: "Una versión más expresiva de la identidad para afición, torneos o aniversarios.",
      },
      {
        title: "Edición de temporada",
        text: "Año, categoría o logro deportivo integrados sin alterar el escudo principal.",
      },
    ],
    faq: [
      {
        question: "¿Podemos utilizar el escudo del club?",
        answer:
          "Sí, si nos facilitáis un archivo adecuado y contáis con autorización para usarlo. Revisaremos su adaptación a la técnica elegida.",
      },
      {
        question: "¿Cada jugador puede llevar nombre y dorsal?",
        answer:
          "Sí. Esos datos pueden variar por prenda mientras se mantiene el diseño común del equipo.",
      },
      {
        question: "¿Podemos mezclar jugadores y cuerpo técnico?",
        answer:
          "Sí. Podemos organizar personalizaciones diferentes para jugadores, entrenadores y otras funciones dentro del mismo grupo.",
      },
      {
        question: "¿El escudo queda mejor bordado o estampado?",
        answer:
          "Depende de su tamaño, detalle y colores. Os mostraremos la opción más adecuada antes de confirmar el pedido.",
      },
      {
        question: "¿Podemos llevar nombres o dorsales distintos?",
        answer:
          "El nombre individual está incluido. Contadnos cómo queréis combinar nombres, dorsales y escudo para revisar la composición y los acabados.",
      },
    ],
  },
};

export const audiencePageList = Object.values(audiencePages);
