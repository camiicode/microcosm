export interface CardOption {
  label: string;
  /** Cosmetic effect description. Not yet executed. */
  effect: string;
}

export interface Card {
  id: string;
  title: string;
  body: string;
  options: [CardOption, CardOption, CardOption];
}

export const CARDS: Card[] = [
  {
    id: 'first-spark',
    title: 'La primera chispa',
    body: 'Un rayo ha incendiado el bosque del este. Las criaturas observan desde lejos, temerosas y fascinadas.',
    options: [
      { label: 'Dejar que aprendan', effect: 'Ellos han descubierto el fuego por sí mismos.' },
      { label: 'Apagarlo', effect: 'El fuego se extingue. Nada cambia esta generación.' },
      { label: 'Guiar la llama', effect: 'El fuego controlado acelera su desarrollo.' },
    ],
  },
  {
    id: 'wounded-elk',
    title: 'Un animal herido',
    body: 'Un gran alce yace con la pata quebrada. La manada lo ha encontrado.',
    options: [
      { label: 'Dejar que se alimenten', effect: 'La comida abunda esta estación.' },
      { label: 'Ahuyentarlos', effect: 'El alce muere solo. La tierra se enriquece.' },
      { label: 'Cazarlo juntos', effect: 'Una tradición compartida nace.' },
    ],
  },
  {
    id: 'strange-mushrooms',
    title: 'Hongos extraños',
    body: 'Los hongos pálidos crecen en la sombra. Algunos no se levantan después de comerlos.',
    options: [
      { label: 'Advertirles', effect: 'Los hongos son evitados. Tres almas salvadas.' },
      { label: 'No intervenir', effect: 'Los supervivientes desarrollan resistencia.' },
      { label: 'Estudiarlos', effect: 'Un conocimiento oscuro y útil se revela.' },
    ],
  },
  {
    id: 'the-rift',
    title: 'La grieta',
    body: 'El río ha cambiado de curso. El viejo cruce ya no existe.',
    options: [
      { label: 'Dejar que fluya', effect: 'Una llanura fértil nace donde antes había piedra.' },
      { label: 'Desviar la corriente', effect: 'Se salvan veinte parcelas de tierra.' },
      { label: 'Explotar la grieta', effect: 'Los minerales del fondo son accesibles.' },
    ],
  },
  {
    id: 'gift-of-grain',
    title: 'El regalo del grano',
    body: 'Uno de ellos ha guardado semillas de la última cosecha. Las ha plantado en hileras.',
    options: [
      { label: 'Fomentar la práctica', effect: 'La agricultura echa raíces.' },
      { label: 'Ignorar', effect: 'La práctica se pierde esta generación.' },
      { label: 'Centralizar el granero', effect: 'El excedente sostiene una élite.' },
    ],
  },
  {
    id: 'first-wall',
    title: 'La primera muralla',
    body: 'Apilan piedras en el borde del poblado. No para una casa — para un límite.',
    options: [
      { label: 'Ayudar a construir', effect: 'Se sienten más seguros, pero más aislados.' },
      { label: 'Desalentarlo', effect: 'Sin muros, el diálogo con los vecinos florece.' },
      { label: 'Inventar una amenaza', effect: 'El miedo los une contra un enemigo imaginario.' },
    ],
  },
  {
    id: 'drought',
    title: 'Sequía',
    body: 'Cuarenta días sin lluvia. El río es apenas un hilo. El grano se vuelve polvo.',
    options: [
      { label: 'No hacer nada', effect: 'Los más débiles perecen. Los fuertes migran.' },
      { label: 'Sembrar nubes', effect: 'La lluvia vuelve. La tierra revive.' },
      { label: 'Abrir el granero', effect: 'El líder es recordado como héroe.' },
    ],
  },
  {
    id: 'merchant-offer',
    title: 'La oferta del mercader',
    body: 'Un extranjero llega con telas teñidas y busca sal. Sonríe demasiado.',
    options: [
      { label: 'Permitir el comercio', effect: 'Una ruta comercial se establece.' },
      { label: 'Confiscar sus bienes', effect: 'Riqueza inmediata, enemigos duraderos.' },
      { label: 'Enseñarles a navegar', effect: 'Un primer contacto se vuelve inevitable.' },
    ],
  },
  {
    id: 'child-prodigy',
    title: 'Una niña prodigio',
    body: 'Cuenta estrellas mejor que los ancianos cuentan cabras. Pregunta por qué la luna no cae.',
    options: [
      { label: 'Educarla', effect: 'Su nombre será recordado por generaciones.' },
      { label: 'Ponerla a trabajar', effect: 'Manos útiles hoy, mente perdida mañana.' },
      { label: 'Enviarla a un rival', effect: 'El conocimiento es un regalo envenenado.' },
    ],
  },
  {
    id: 'the-scribe',
    title: 'El escriba rebelde',
    body: 'Ha escrito lo que el jefe dijo realmente, no lo que quería ser recordado. Las tablillas se leen en voz alta.',
    options: [
      { label: 'Proteger al escriba', effect: 'La verdad se convierte en arma.' },
      { label: 'Apoyar al jefe', effect: 'La estabilidad tiene un precio.' },
      { label: 'Destruir las tablillas', effect: 'La historia se pierde. La paz se conserva.' },
    ],
  },
  {
    id: 'plague-ports',
    title: 'Plaga en los puertos',
    body: 'Los barcos traen grano y algo más. Los muelles están silenciosos de un modo antinatural.',
    options: [
      { label: 'Cuarentena', effect: 'El comercio sufre. La facción sobrevive.' },
      { label: 'Dejar pasar el comercio', effect: 'Muere un tercio. Los demás se vuelven inmunes.' },
      { label: 'Buscar una cura', effect: 'Se abre un camino hacia la medicina.' },
    ],
  },
  {
    id: 'theelection',
    title: 'La elección',
    body: 'Por primera vez eligen quién hablará por ellos. Las papeletas son de barro.',
    options: [
      { label: 'Asegurar un voto justo', effect: 'Nace una tradición de ley.' },
      { label: 'Manipular el resultado', effect: 'El resentimiento aguarda en silencio.' },
      { label: 'Dejar que decidan', effect: 'El resultado es incierto pero auténtico.' },
    ],
  },
];
