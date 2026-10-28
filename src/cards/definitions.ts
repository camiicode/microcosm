export type CardEffect =
  | { kind: 'food'; amount: number }
  | { kind: 'rp'; amount: number }
  | { kind: 'noop' };

export interface CardOption {
  label: string;
  /** Human-readable description of the effect. */
  description: string;
  effect: CardEffect;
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
      { label: 'Dejar que aprendan', description: 'Sin efecto: descubren el fuego por sí mismos.', effect: { kind: 'noop' } },
      { label: 'Apagarlo', description: 'Sin efecto: el fuego se extingue esta generación.', effect: { kind: 'noop' } },
      { label: 'Guiar la llama', description: '+30 ADN: el fuego controlado acelera su desarrollo.', effect: { kind: 'rp', amount: 30 } },
    ],
  },
  {
    id: 'wounded-elk',
    title: 'Un animal herido',
    body: 'Un gran alce yace con la pata quebrada. La manada lo ha encontrado.',
    options: [
      { label: 'Dejar que se alimenten', description: '+20 de comida para la facción.', effect: { kind: 'food', amount: 20 } },
      { label: 'Ahuyentarlos', description: 'Sin efecto: la tierra se enriquece sin cambio numérico.', effect: { kind: 'noop' } },
      { label: 'Cazarlo juntos', description: '+30 ADN: una tradición compartida nace.', effect: { kind: 'rp', amount: 30 } },
    ],
  },
  {
    id: 'strange-mushrooms',
    title: 'Hongos extraños',
    body: 'Los hongos pálidos crecen en la sombra. Algunos no se levantan después de comerlos.',
    options: [
      { label: 'Advertirles', description: 'Sin efecto: tres almas salvadas sin cambio numérico.', effect: { kind: 'noop' } },
      { label: 'No intervenir', description: '+30 ADN: los supervivientes desarrollan resistencia.', effect: { kind: 'rp', amount: 30 } },
      { label: 'Estudiarlos', description: '+30 ADN: conocimiento oscuro y útil se revela.', effect: { kind: 'rp', amount: 30 } },
    ],
  },
  {
    id: 'the-rift',
    title: 'La grieta',
    body: 'El río ha cambiado de curso. El viejo cruce ya no existe.',
    options: [
      { label: 'Dejar que fluya', description: '+20 de comida: una llanura fértil nace.', effect: { kind: 'food', amount: 20 } },
      { label: 'Desviar la corriente', description: '+20 de comida: se salvan veinte parcelas de tierra.', effect: { kind: 'food', amount: 20 } },
      { label: 'Explotar la grieta', description: '+30 ADN: los minerales del fondo son accesibles.', effect: { kind: 'rp', amount: 30 } },
    ],
  },
  {
    id: 'gift-of-grain',
    title: 'El regalo del grano',
    body: 'Uno de ellos ha guardado semillas de la última cosecha. Las ha plantado en hileras.',
    options: [
      { label: 'Fomentar la práctica', description: '+20 de comida: la agricultura echa raíces.', effect: { kind: 'food', amount: 20 } },
      { label: 'Ignorar', description: 'Sin efecto: la práctica se pierde esta generación.', effect: { kind: 'noop' } },
      { label: 'Centralizar el granero', description: '+20 de comida: el excedente sostiene una élite.', effect: { kind: 'food', amount: 20 } },
    ],
  },
  {
    id: 'first-wall',
    title: 'La primera muralla',
    body: 'Apilan piedras en el borde del poblado. No para una casa — para un límite.',
    options: [
      { label: 'Ayudar a construir', description: 'Sin efecto: se sienten más seguros, pero más aislados.', effect: { kind: 'noop' } },
      { label: 'Desalentarlo', description: 'Sin efecto: el diálogo con los vecinos florece.', effect: { kind: 'noop' } },
      { label: 'Inventar una amenaza', description: 'Sin efecto: el miedo los une contra un enemigo imaginario.', effect: { kind: 'noop' } },
    ],
  },
  {
    id: 'drought',
    title: 'Sequía',
    body: 'Cuarenta días sin lluvia. El río es apenas un hilo. El grano se vuelve polvo.',
    options: [
      { label: 'No hacer nada', description: 'Sin efecto: los más débiles perecen, los fuertes migran.', effect: { kind: 'noop' } },
      { label: 'Sembrar nubes', description: '+20 de comida: la lluvia vuelve y la tierra revive.', effect: { kind: 'food', amount: 20 } },
      { label: 'Abrir el granero', description: 'Sin efecto: el líder es recordado como héroe.', effect: { kind: 'noop' } },
    ],
  },
  {
    id: 'merchant-offer',
    title: 'La oferta del mercader',
    body: 'Un extranjero llega con telas teñidas y busca sal. Sonríe demasiado.',
    options: [
      { label: 'Permitir el comercio', description: 'Sin efecto: una ruta comercial se establece.', effect: { kind: 'noop' } },
      { label: 'Confiscar sus bienes', description: '+20 de comida: riqueza inmediata, enemigos duraderos.', effect: { kind: 'food', amount: 20 } },
      { label: 'Enseñarles a navegar', description: '+30 ADN: un primer contacto se vuelve inevitable.', effect: { kind: 'rp', amount: 30 } },
    ],
  },
  {
    id: 'child-prodigy',
    title: 'Una niña prodigio',
    body: 'Cuenta estrellas mejor que los ancianos cuentan cabras. Pregunta por qué la luna no cae.',
    options: [
      { label: 'Educarla', description: '+30 ADN: su nombre será recordado por generaciones.', effect: { kind: 'rp', amount: 30 } },
      { label: 'Ponerla a trabajar', description: '+20 de comida: manos útiles hoy.', effect: { kind: 'food', amount: 20 } },
      { label: 'Enviarla a un rival', description: '+30 ADN: el conocimiento es un regalo envenenado.', effect: { kind: 'rp', amount: 30 } },
    ],
  },
  {
    id: 'the-scribe',
    title: 'El escriba rebelde',
    body: 'Ha escrito lo que el jefe dijo realmente, no lo que quería ser recordado. Las tablillas se leen en voz alta.',
    options: [
      { label: 'Proteger al escriba', description: 'Sin efecto: la verdad se convierte en arma.', effect: { kind: 'noop' } },
      { label: 'Apoyar al jefe', description: 'Sin efecto: la estabilidad tiene un precio.', effect: { kind: 'noop' } },
      { label: 'Destruir las tablillas', description: 'Sin efecto: la historia se pierde, la paz se conserva.', effect: { kind: 'noop' } },
    ],
  },
  {
    id: 'plague-ports',
    title: 'Plaga en los puertos',
    body: 'Los barcos traen grano y algo más. Los muelles están silenciosos de un modo antinatural.',
    options: [
      { label: 'Cuarentena', description: '+20 de comida: el comercio sufre, la facción sobrevive.', effect: { kind: 'food', amount: 20 } },
      { label: 'Dejar pasar el comercio', description: 'Sin efecto: muere un tercio, los demás se vuelven inmunes.', effect: { kind: 'noop' } },
      { label: 'Buscar una cura', description: '+30 ADN: se abre un camino hacia la medicina.', effect: { kind: 'rp', amount: 30 } },
    ],
  },
  {
    id: 'theelection',
    title: 'La elección',
    body: 'Por primera vez eligen quién hablará por ellos. Las papeletas son de barro.',
    options: [
      { label: 'Asegurar un voto justo', description: 'Sin efecto: nace una tradición de ley.', effect: { kind: 'noop' } },
      { label: 'Manipular el resultado', description: 'Sin efecto: el resentimiento aguarda en silencio.', effect: { kind: 'noop' } },
      { label: 'Dejar que decidan', description: 'Sin efecto: el resultado es incierto pero auténtico.', effect: { kind: 'noop' } },
    ],
  },
];
