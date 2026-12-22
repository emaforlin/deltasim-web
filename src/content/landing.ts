/**
 * Landing page copy — Delta D0 by E22 Labs
 * All visible text lives here so it can be updated without touching components.
 * Keys are in English; values are in Spanish.
 *
 * Voice: one sim racer telling another about it. Say the concrete thing, in whole
 * sentences. No slogans, no pairs or trios of short phrases, no rhetorical questions.
 *
 * What this is: an open, non-commercial project, BYOH (bring your own hardware). The
 * reader buys the board; the software is free. Nothing is for sale, and the case in the
 * renders is a prototype, so never write as if the finished dash could be bought. What
 * does not exist yet (the Delta Companion App, a ready-made firmware file) is
 * "próximamente", with no date.
 */

/** The public repositories. The skin editor has none to show: it goes inside the Companion App. */
export const repos = {
  dash: "https://github.com/emaforlin/simracing_dash",
  site: "https://github.com/emaforlin/deltasim-web",
};

/** The link to the downloads page, in the header and the footer. */
export const downloads = {
  label: "Descargas",
  href: "/downloads",
};

export const meta = {
  title: "Delta D0 by E22 Labs — Tu dash para sim racing",
  description:
    "Armá tu propio dash de simracing de bajo costo: comprás una placa y le instalás nuestro firmware, gratis y abierto. El proyecto está en GitHub.",
  ogImage: "/og/og-default.jpg",
};

export const header = {
  ctaLabel: "Ver en GitHub",
  downloadsLabel: downloads.label,
};

export const hero = {
  tagline: "Armá tu propio dash de simracing.",
  lead: "Comprás una placa de unos USD 50 y le instalás nuestro firmware, que es gratis y abierto. La Delta Companion App, con el editor de skins adentro, llega próximamente.",
  mono: "Un proyecto abierto, a bajo costo",
  pieces: ["Firmware", "Companion App (próximamente)", "Diseños personalizados"],
  ctaLabel: "Ver el proyecto en GitHub",
  mediaAlt:
    "Prototipo del Delta D0 visto de tres cuartos, encendido, con la marcha, el delta y los tiempos de vuelta en pantalla",
  mediaNote:
    "Render de nuestro prototipo. La placa se compra aparte y la carcasa todavía no se consigue.",
};

/** The whole picture, right after the hero: four pieces that make one dash. `soon` marks what cannot be used yet. */
export const ecosystem = {
  heading: "Un ecosistema para armar tu dash",
  lead: "Cuatro piezas pensadas para trabajar juntas. La placa la ponés vos.",
  items: [
    {
      title: "Firmware",
      body: "Convierte la placa en un dash. Es gratis y abierto: el código está en GitHub y lo instalás por USB.",
      soon: false,
    },
    {
      title: "Delta Companion App",
      body: "La app de Windows que va a leer la telemetría del juego y mandársela al dash por USB. Hoy lo hace el exporter, un programa aparte que está en el mismo repo que el firmware.",
      soon: true,
    },
    {
      title: "Editor de skins",
      body: "Viene adentro de la app. Vas a diseñar tu pantalla arrastrando widgets, o a modificar una que te pasó otra persona.",
      soon: true,
    },
    {
      title: "Actualizaciones",
      body: "La app te va a avisar cuando haya una versión nueva del firmware, y la vas a instalar con un clic.",
      soon: true,
    },
  ],
  soonLabel: "Próximamente",
};

/** What the reader brings and what the project gives. The board is the only one the firmware accepts. */
export const byoh = {
  heading: "Vos ponés la placa, nosotros el software",
  lead: "Comprás la placa por tu cuenta y le instalás Delta D0. El firmware es gratis y abierto.",
  columns: [
    {
      title: "Vos ponés",
      items: [
        "La placa Waveshare ESP32-S3-Touch-LCD-7B",
        "Una tarjeta microSD para guardar las skins",
        "Un cable USB para conectarla a la PC",
        "Una PC con Windows 10 o más nuevo",
      ],
    },
    {
      title: "Nosotros ponemos",
      items: [
        "El firmware, gratis y abierto, para convertirla en un dashboard funcional",
        "El exporter, el programa de Windows que le manda los datos del simulador",
        "La Delta Companion App, con el editor de skins adentro (próximamente)",
      ],
    },
  ],
  price:
    "La placa cuesta alrededor de USD 50 en Amazon, según el momento y el envío. Es lo que más pesa en el costo: por el software no se paga nada.",
  note: "Tiene que ser exactamente ese modelo de placa, o el que viene sin Touch. No dudes en consultarnos.",
  guideLink: {
    label: "Cómo saber si la placa que vas a comprar sirve",
    href: "/board",
  },
};

/**
 * One entry per strength, in page order. Only claim what the product does today:
 * skins go on the SD card (no USB upload), and ACC and iRacing are the only sims.
 * What is planned goes in `roadmap`.
 */
export const features = {
  skins: {
    heading: "Diseñá tu dashboard como quieras",
    body: "Con el Dash Editor vas a poder diseñar tus propias skins o modificar existentes.",
    points: [
      "Widgets predefinidos. Leds, indicadores, barras, texto e imágenes son algunos de ellos",
      "Múltiples páginas por skin",
      "Alertas y ventanas flotantes (próximamente)",
    ],
    /** One slide per skin, in order. `id` is the folder of its shots in src/assets/renders. */
    showcase: {
      label: "Skins de ejemplo",
      previous: "Skin anterior",
      next: "Skin siguiente",
      goTo: "Ver la skin",
      pause: "Pausar el cambio automático",
      play: "Reanudar el cambio automático",
      /** Seconds each skin stays before the next one. Off with reduced motion. */
      autoplaySeconds: 5,
      items: [
        {
          id: "delta-demo",
          name: "Delta D0 Demo",
          blurb:
            "Luces de cambio, delta, marcha, tiempos de vuelta, nafta, posición, control de tracción, ABS, mapa y presiones, en una sola página.",
          alt: "Delta D0 de frente, con una skin que muestra luces de cambio, delta, marcha, velocidad, nafta y presiones",
        },
        {
          id: "radical_sr10",
          name: "Radical SR10",
          blurb:
            "Una fila de luces azules y una barra de RPM con las marchas marcadas. La marcha va grande en el centro, y los tiempos, el delta, la velocidad, las temperaturas y la nafta, en recuadros.",
          alt: "Delta D0 de frente, con una skin de fondo azul oscuro: fila de luces azules, barra roja de RPM con las marchas del 1 al 8, marcha 4 grande al centro y recuadros con tiempo de vuelta, mejor vuelta, delta, velocidad, temperaturas, nafta y vuelta",
        },
        {
          id: "tatuus_fa01",
          name: "Tatuus FA01",
          blurb:
            "Un diseño mínimo: seis luces de cambio, las RPM y la marcha al centro, cuatro datos a los costados y la mejor y la última vuelta abajo.",
          alt: "Delta D0 de frente, con una skin minimalista sobre fondo negro: seis luces verdes y rojas, RPM y marcha 4 al centro, temperaturas de aceite y agua, nafta, velocidad y los tiempos de mejor y última vuelta",
        },
      ],
    },
  },
  simulators: {
    heading: "Soporta Assetto Corsa Competizione e iRacing",
    body: "Estamos trabajando duro para sumar Assetto Corsa a los juegos soportados",
    imageAlt:
      "Dos autos GT3 oscuros con los faros encendidos, a la par en una curva al atardecer, con los pianos rojos y blancos en primer plano",
  },
  telemetry: {
    heading: "Todos los datos relevantes a tu alcance",
    body: "Cerca de 50 datos de telemetría disponibles: tiempos, temperaturas, RPM del motor y más.",
    points: [
      "Delta, vuelta actual, última y mejor",
      "Consumo por vuelta y vueltas que quedan en el tanque",
      "Presión y temperatura de las gomas",
      "ABS, TC, mapa motor y limitador de boxes",
    ],
    note: "* No todos los simuladores publican todos los datos. Cada simulador publica datos distintos.",
    imageAlt:
      "Primer plano de la pantalla del Delta D0: luces de cambio verdes y amarillas, y un delta de menos 0.214 sobre fondo verde",
  },
  controls: {
    heading: "Más inmersión",
    points: [
      "Navegá entre las páginas usando los botones de tu volante o del teclado",
      "Cada auto puede cargar su propia skin",
    ],
    imageAlt:
      "Manos con guantes sobre un volante de simracing, con el Delta D0 montado detrás mostrando marcha, delta y tiempos, frente al monitor del simulador",
    caption: "Imagen ilustrativa.",
  },
  housing: {
    heading: "También diseñamos nuestra carcasa",
    body: "Es un prototipo y por ahora no se consigue. Queremos publicar los archivos para que la imprimas en 3D. Hasta entonces, la placa funciona igual sin carcasa o con la que le quieras hacer.",
    imageAlt:
      "Prototipo desarmado en capas: marco frontal, pantalla con su placa, carcasa trasera, tapa del cable y tornillos",
    detailAlt:
      "Parte trasera de la carcasa prototipo, con el logo grabado, cuatro orificios de fijación y ranuras de ventilación",
  },
};

/**
 * Terms that mean something specific inside this project. A word that means the same here as
 * anywhere else (ecosistema, firmware, telemetría, delta) does not belong. Each one shows as a
 * tooltip the first time it appears in a block of text, and all of them are listed in the
 * glossary section. `match` are the spellings to look for, longest first.
 */
export const glossary = {
  heading: "Glosario",
  lead: "Lo que quiere decir cada palabra dentro de Delta D0.",
  tooltipHint: "Qué significa",
  terms: [
    {
      id: "dash",
      term: "Dash",
      match: ["dashboard", "dash"],
      definition:
        "La pantalla que ponés delante tuyo, junto al volante, con la marcha, los tiempos, el delta, las temperaturas y las presiones mientras corrés. La placa con nuestro software instalado o un producto similar.",
    },
    {
      id: "placa",
      term: "Placa",
      match: ["placa"],
      definition:
        "Kit de desarrollo fabricado por Waveshare que contiene la pantalla de 7 pulgadas con el chip adentro: la Waveshare ESP32-S3-Touch-LCD-7B, o la versión sin táctil. Es lo único que comprás por tu cuenta, y tiene que ser ese modelo.",
    },
    {
      id: "byoh",
      term: "BYOH",
      match: ["BYOH"],
      definition:
        "Bring your own hardware, o sea, traé tu propio hardware. Vos comprás la placa y nosotros te damos el software para convertirla en dash.",
    },
    {
      id: "companion",
      term: "Delta Companion App",
      match: ["Delta Companion App", "Companion App"],
      definition:
        "El programa de Windows que estamos armando, también llamado Companion App. Va a leer los datos del simulador y mandarlos al dash, que es lo que hoy hace el exporter, y va a traer adentro el editor de skins (Dash Editor). Todavía no está disponible.",
    },
    {
      id: "editor",
      term: "Editor de skins",
      match: ["Editor de skins", "Dash Editor", "editor de pantallas"],
      definition:
        "La parte de la Companion App donde vas a diseñar tu pantalla arrastrando elementos, sin programar. La skin que armes va a la tarjeta microSD del dash.",
    },
    {
      id: "skin",
      term: "Skin",
      match: ["skins", "skin"],
      definition:
        "El diseño de la pantalla del dash: qué datos se ven, dónde y con qué estilo. Se guarda en la tarjeta microSD y se puede compartir con otras personas.",
    },
    {
      id: "pagina",
      term: "Página",
      match: ["páginas", "página"],
      definition:
        "Cada pantalla dentro de una skin. Una skin puede tener hasta cuatro, por ejemplo una para carrera y otra para clasificación, y pasás de una a otra con los botones de tu volante o del teclado.",
    },
    {
      id: "widget",
      term: "Widget",
      match: ["widgets", "widget"],
      definition:
        "Cada elemento que armás en una página: un texto, una imagen, una barra, un indicador o la tira de leds. Los arrastrás en el editor y los conectás a un dato.",
    },
    {
      id: "dato",
      term: "Dato",
      match: ["datos de telemetría"],
      definition:
        "Una pieza de información que publica el simulador, como la marcha, el delta o la presión de un neumático. Cada widget muestra uno. No todos los simuladores publican los mismos.",
    },
  ],
};

/** Planned, not available yet. Approved by the owner. No dates, no promises of order. */
export const roadmap = {
  heading: "Lo que todavía falta",
  lead: "Hay cosas que todavía necesitan refinarse o están en proceso. Es lo que queremos sumar, en el futuro. Si querés seguir el avance o dar una mano, el proyecto está en GitHub.",
  items: [
    {
      title: "Assetto Corsa",
      description: "El original. Es el próximo simulador que queremos agregar.",
    },
    {
      title: "Carcasa D0",
      description: "Modelos 3D para que los imprimas.",
    },
    {
      title: "Skins por defecto",
      description: "Para los autos más usados e icónicos.",
    },
    {
      title: "Mapeo de skin para cada auto en la app",
      description: "Dalo por hecho. Ya está en camino.",
    },
    {
      title: "Delta Companion App",
      description:
        "Una sola app de Windows para la telemetría y el editor de skins, gratis.",
    },
    {
      title: "Actualizar el dash desde la app",
      description:
        "Va a avisarte cuando haya una versión nueva y la instalás con un clic.",
    },
  ],
};

export const howItWorks = {
  heading: "Cómo se arma hoy",
  steps: [
    {
      number: "1",
      heading: "Conseguís la placa",
      body: "La comprás donde te convenga, siempre que sea el modelo compatible.",
    },
    {
      number: "2",
      heading: "Instalás el firmware",
      body: "Bajás el código de GitHub, lo compilás con ESP-IDF, la herramienta gratuita del fabricante del chip, y lo grabás en la placa por USB. Los pasos están en el repo.",
    },
    {
      number: "3",
      heading: "Abrís el exporter y entrás a pista",
      body: "Es un programa de Windows que también está en el repo. Le decís en qué puerto está el dash y, cuando arranca la sesión, aparecen los datos. Más adelante, de esto se va a ocupar la Companion App.",
    },
  ],
};

export const faq = {
  heading: "Preguntas frecuentes",
  items: [
    {
      question: "¿Cuánto cuesta?",
      answer:
        "La placa cuesta alrededor de USD 50 en Amazon, según el momento y el envío. El software es gratis: Delta D0 es un proyecto abierto y sin fines comerciales.",
    },
    {
      question: "¿Qué quiere decir BYOH?",
      answer:
        "Bring your own hardware, o sea, traé tu propio hardware. Vos comprás la placa y nosotros te damos el software, gratis.",
    },
    {
      question: "¿Puedo armarlo yo mismo?",
      answer:
        "Sí, esa es la idea. Comprás la placa, compilás el firmware y lo grabás por USB. No hace falta soldar. La carcasa es opcional; queremos publicar el modelo para que la imprimas en 3D.",
    },
    {
      question: "¿Tengo que saber programar?",
      answer:
        "No hace falta escribir código, pero hoy instalar el firmware lleva algunos comandos en una terminal, con los pasos que están en el repo.",
    },
    {
      question: "¿Venden el dash armado?",
      answer:
        "No, no vendemos nada. Publicamos el software y la placa la comprás vos, así el costo queda al mínimo.",
    },
    {
      question: "¿Puedo usar otra placa?",
      answer:
        "No. El software está hecho para la Waveshare ESP32-S3-Touch-LCD-7B, o su versión sin táctil. Antes de comprar, fijate que el modelo sea ese.",
      link: { label: "Qué revisar antes de comprarla", href: "/board" },
    },
    {
      question: "¿Con qué juegos anda?",
      answer:
        "Assetto Corsa Competizione e iRacing. El próximo que queremos sumar es Assetto Corsa.",
    },
    {
      question: "¿Ya puedo usar la Companion App y el editor de skins?",
      answer:
        "Todavía no. El editor va a venir adentro de la Delta Companion App, que está en desarrollo. Mientras tanto, los datos se los manda al dash el exporter, que está en el repo.",
    },
    {
      question: "¿Necesita internet?",
      answer:
        "Para bajarlo e instalarlo, sí. Para mostrar los datos, no: le llegan de la PC por el cable USB.",
    },
    {
      question: "¿Qué hago si algo falla?",
      answer:
        "Si es el software, contanos en GitHub qué pasó, con un issue en el repo. La garantía de la placa es la del lugar donde la compraste.",
    },
    {
      question: "¿Puedo colaborar?",
      answer:
        "Sí. Podés contarnos un problema, proponer una idea o mandar un cambio en el código, todo desde GitHub.",
      link: { label: "Ir al repo", href: repos.dash },
    },
  ],
};

export const finalCta = {
  heading: "El proyecto está en GitHub",
  lead: "Ahí está el código, los pasos para instalarlo y lo que estamos haciendo ahora. Si encontrás un problema o tenés una idea, contanos en un issue.",
  links: [
    {
      label: "Firmware y exporter",
      description: "El código del dash y del programa que le manda los datos del simulador.",
      href: repos.dash,
    },
    {
      label: "Este sitio",
      description: "El código de la página que estás leyendo.",
      href: repos.site,
    },
  ],
};

export const footer = {
  tagline: "Hecho por un sim racer",
  links: {
    downloads: { label: downloads.label, href: downloads.href },
    github: { label: "GitHub", href: repos.dash },
    instagram: { label: "Instagram", href: "https://instagram.com/e22labs" },
    email: { label: "Contacto", href: "mailto:hola@e22labs.com" },
    privacy: { label: "Privacidad", href: "/privacidad" },
  },
  imagesNote:
    "Las imágenes son renders de nuestro prototipo. La placa se compra aparte y la carcasa todavía no se consigue.",
  copyright: "© 2026 E22 Labs",
};

/**
 * /downloads. Fixed links only: the page asks GitHub for nothing. `status` says whether there is
 * something to download; when the first firmware release is out, reword its status, its body and the lead.
 * The Companion App gets a link when it exists: it will be released from a repository of its own.
 */
export const downloadsPage = {
  title: "Descargas — Delta D0 by E22 Labs",
  description:
    "Dónde conseguir el firmware de Delta D0 y el exporter, qué se puede usar hoy y qué llega más adelante.",
  heading: "Descargas",
  lead: "Todo el software es gratis. Todavía no hay archivos listos para bajar: por ahora el firmware y el exporter se compilan desde el código, que está en GitHub con los pasos.",
  items: [
    {
      title: "Firmware",
      status: "Archivo listo: próximamente",
      body: "Es lo que convierte la placa en un dash. Las versiones listas para instalar se van a publicar en los Releases del repo. Mientras tanto, lo compilás con ESP-IDF y lo grabás por USB.",
      links: [
        { label: "Ver los Releases en GitHub", href: `${repos.dash}/releases/` },
        { label: "Cómo compilar el firmware", href: `${repos.dash}#esp-idf-firmware` },
      ],
    },
    {
      title: "Exporter",
      status: "Por ahora, desde el código",
      body: "El programa de Windows que lee los datos del simulador y se los manda al dash por USB. Es el que se usa hoy, hasta que esté la Companion App, y también se compila desde el repo.",
      links: [
        { label: "Cómo compilar el exporter", href: `${repos.dash}#telemetry-exporter-windows` },
      ],
    },
    {
      title: "Delta Companion App",
      status: "Próximamente",
      body: "Va a reemplazar al exporter y a traer adentro el editor de skins, que no se baja aparte. Está en desarrollo.",
      links: [],
    },
  ],
  board: {
    heading: "¿Todavía no tenés la placa?",
    body: "El firmware funciona en un modelo puntual, con táctil o sin táctil, y hay otros muy parecidos que no sirven.",
    link: { label: "Qué revisar antes de comprarla", href: "/board" },
  },
};

/** Buying guide at /board. Board facts come from Waveshare's product page and wiki. */
export const boardPage = {
  title: "Antes de comprar la placa — Delta D0 by E22 Labs",
  description:
    "Qué modelo de placa sirve para Delta D0, qué preguntarle al vendedor y qué revisar antes de pagar.",
  heading: "Antes de comprar la placa",
  lead: "Delta D0 funciona en una placa puntual. Hay otras muy parecidas que no sirven, así que conviene revisar esto antes de pagar.",
  models: {
    heading: "El modelo exacto",
    columns: ["Modelo", "Táctil", "¿Sirve?"],
    rows: [
      {
        model: "Waveshare ESP32-S3-Touch-LCD-7B",
        touch: "Sí",
        verdict: "Sí",
        works: true,
      },
      {
        model: "Waveshare ESP32-S3-LCD-7B",
        touch: "No",
        verdict: "Sí",
        works: true,
      },
      {
        model: "Waveshare ESP32-S3-Touch-LCD-7 (sin la B)",
        touch: "Sí",
        verdict: "No, es de 800×480",
        works: false,
      },
      {
        model: "Otras pantallas de 7 pulgadas con ESP32-S3",
        touch: "Varía",
        verdict: "No",
        works: false,
      },
    ],
    note: "Delta D0 no usa el táctil, así que las dos versiones 7B se ven igual en pista.",
  },
  listing: {
    heading: "Qué tiene que decir la publicación",
    items: [
      "La marca Waveshare y el nombre completo del modelo, con la B al final.",
      "Pantalla de 1024×600.",
      "16 MB de flash y 8 MB de PSRAM. A veces figura como N16R8.",
    ],
  },
  seller: {
    heading: "Preguntas para el vendedor",
    lead: "Copiá las preguntas, pegalas en el chat de la tienda y compará lo que te contesten con lo que figura debajo de cada una.",
    greeting: "Hola, antes de comprar quería confirmar unos datos:",
    farewell: "¡Gracias!",
    questions: [
      {
        question:
          "¿Es Waveshare original? ¿Qué modelo exacto figura en la etiqueta de la caja?",
        expected: "Tiene que decir ESP32-S3-Touch-LCD-7B o ESP32-S3-LCD-7B.",
      },
      {
        question: "¿Qué resolución tiene la pantalla?",
        expected: "1024×600. Si es 800×480, es otra placa.",
      },
      {
        question: "¿Cuánta memoria flash y PSRAM tiene?",
        expected: "16 MB de flash y 8 MB de PSRAM.",
      },
      {
        question:
          "¿Me podés mandar una foto de la etiqueta y del dorso de la placa que me vas a enviar?",
        expected:
          "Una foto propia te muestra lo que vas a recibir; la del catálogo no.",
      },
      {
        question:
          "¿Es nueva o usada? ¿Le cargaron algún firmware o le activaron Secure Boot o el cifrado de flash?",
        expected:
          "Lo ideal es que sea nueva y sin ninguna de esas protecciones activadas.",
      },
      {
        question: "¿Qué viene en la caja?",
        expected: "No des por hecho que trae cable USB o tarjeta microSD.",
      },
      {
        question:
          "Si el modelo que llega no es el publicado, ¿aceptan cambio o devolución?",
        expected: "Fijate también cuántos días tenés.",
      },
    ],
    copyLabel: "Copiar mensaje",
    messageLabel: "Ver el mensaje completo",
    copiedMessage: "Mensaje copiado.",
    copyErrorMessage: "No pudimos copiarlo. Seleccioná el texto de abajo.",
  },
  tips: {
    heading: "Consejos",
    items: [
      "Desconfiá de un título genérico, como “pantalla ESP32 7 pulgadas”, y de un precio muy por debajo del resto. Puede ser la de 800×480.",
      "Evitá las usadas. Las protecciones de seguridad del chip no se pueden desactivar una vez grabadas, y con ellas puede que no se pueda instalar Delta D0.",
      "Sumá a la compra una tarjeta microSD y un cable USB-C que transmita datos. Los que solo cargan no sirven.",
      "Cuando llegue, revisá el modelo y la resolución antes de que venza el plazo de cambio.",
    ],
  },
  closing: {
    text: "Si seguís con dudas, mandanos el link de la publicación antes de comprar a",
    email: "hola@e22labs.com",
    backLabel: "Volver al inicio",
  },
};

export const privacyPage = {
  title: "Política de privacidad — Delta D0 by E22 Labs",
  description:
    "Este sitio no te pide datos ni los guarda. Acá está lo que registra GitHub Pages, donde está publicado.",
  heading: "Política de privacidad",
  updated: "Diciembre 2026",
  sections: [
    {
      heading: "Qué guarda este sitio",
      body: "Nada. No tiene formularios ni cuentas, no usa cookies ni herramientas de analítica y no guarda información en tu navegador. Las imágenes y las tipografías salen del mismo sitio, así que tu navegador no le pide nada a otros servidores.",
    },
    {
      heading: "Qué registra GitHub Pages",
      body: "El sitio está publicado en GitHub Pages, un servicio de GitHub. Según su documentación, GitHub registra y guarda la dirección IP de cada visita por motivos de seguridad, tengas o no una cuenta ahí.",
      link: {
        label: "Lo que dice GitHub sobre estos registros (en inglés)",
        href: "https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages",
      },
    },
    {
      heading: "Enlaces a otros sitios",
      body: "Hay enlaces a GitHub y a Instagram. Si los abrís, valen las políticas de privacidad de esos sitios.",
    },
    {
      heading: "Si nos escribís",
      body: "Si nos mandás un email a hola@e22labs.com, recibimos tu dirección y lo que nos cuentes. Para que borremos esos mensajes, o un email que nos hayas dejado antes en este sitio, pedilo a esa misma dirección.",
    },
    {
      heading: "Cambios en esta política",
      body: "Si algo de esto cambia, actualizamos esta página y la fecha de arriba.",
    },
  ],
};
