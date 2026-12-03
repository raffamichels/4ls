/**
 * O curriculo do Postcards, escrito como historia.
 *
 * Cada fase do mapa e uma CENA: um lugar em Portland (com a Maya, em ingles) e
 * o seu par em Valencia (com a Lucia, em espanhol), onde acontece a mesma
 * coisa. A cena carrega o que o dia ensina de novo -- uma funcao comunicativa
 * (a can-do) e as palavras que ela pede -- e e o cenario de todos os
 * exercicios daquele dia.
 *
 * O que a cena NAO decide: a revisao (repeticao espacada) e o bloco de foco
 * continuam vindo dos erros e do que esta vencendo. A cena so da o lugar onde
 * isso acontece.
 *
 * A progressao e escrita de antemao, fase por fase, do A1 em diante. Fase sem
 * cena escrita cai no comportamento antigo (conteudo escolhido por dominio),
 * entao o curriculo pode crescer capitulo a capitulo sem quebrar nada.
 */

import { FASES_PER_CHAPTER } from './journey';

export type SceneLanguage = 'en' | 'es';

export interface SceneSide {
  /** Quem esta com o viajante. */
  guide: 'Maya' | 'Lucía';
  city: string;
  /** O lugar, como aparece na tela. */
  place: string;
  /** O que esta acontecendo, em portugues, para o aluno ler. */
  situation: string;
}

export interface SceneWord {
  /** O significado em portugues: e a identidade do conceito. */
  gloss: string;
  en: { term: string; example: string; translation: string };
  es: { term: string; example: string; translation: string };
}

export interface Scene {
  /** Chave estavel, ex.: "c1f2". Entra na chave dos pools de conteudo. */
  key: string;
  chapter: number;
  step: number;
  title: string;
  /** A funcao que a fase ensina (id do catalogo de can-dos). */
  canDoId: string;
  /** A situacao comum as duas cidades, em portugues, dita ao aluno ("voce"). */
  shared: string;
  en: SceneSide;
  es: SceneSide;
  words: SceneWord[];
  /**
   * A pagina do diario do viajante nesta fase: a leitura do dia.
   *
   * A historia e a mesma nos dois idiomas, entao a premissa nao cita cidade
   * nem o nome da guia -- cada versao e lida no idioma da sua cidade.
   */
  reading: { title: string; premise: string; focus: string };
}

type SceneInput = Omit<Scene, 'key' | 'chapter' | 'step' | 'en' | 'es'> & {
  en: Omit<SceneSide, 'guide' | 'city'>;
  es: Omit<SceneSide, 'guide' | 'city'>;
};

function chapter(number: number, scenes: SceneInput[]): Scene[] {
  return scenes.map((scene, step) => ({
    ...scene,
    key: `c${number}f${step + 1}`,
    chapter: number - 1,
    step,
    en: { guide: 'Maya', city: 'Portland', ...scene.en },
    es: { guide: 'Lucía', city: 'Valência', ...scene.es },
  }));
}

/** Capitulo 1 -- A chegada (A1). Sobreviver a primeira semana. */
const CHAPTER_1 = chapter(1, [
  {
    title: 'Prazer em conhecer',
    reading: {
      title: 'O nome na placa',
      premise:
        'Primeiro dia. O viajante chega cansado, com uma mala grande. Alguém o espera com uma placa, e o nome dele está escrito errado. Ele ri, se apresenta e diz de onde é. A guia pede desculpa, e os dois saem juntos.',
      focus: 'Como cada idioma diz quem a pessoa é e de onde ela vem.',
    },
    canDoId: 'apresentar-se',
    shared: 'Você acabou de chegar e se apresenta a quem veio te buscar: nome, de onde é, o que faz.',
    en: {
      place: 'Desembarque do aeroporto',
      situation: 'A Maya te espera com uma placa. Seu nome está escrito errado.',
    },
    es: {
      place: 'Estación del Norte',
      situation: 'A Lucía te acha na plataforma antes de você achar a saída.',
    },
    words: [
      {
        gloss: 'o nome',
        en: { term: 'name', example: 'My name is on the sign.', translation: 'Meu nome está na placa.' },
        es: { term: 'el nombre', example: 'Mi nombre está en el cartel.', translation: 'Meu nome está na placa.' },
      },
      {
        gloss: 'a mala',
        en: { term: 'suitcase', example: 'This is my suitcase.', translation: 'Esta é a minha mala.' },
        es: { term: 'la maleta', example: 'Esta es mi maleta.', translation: 'Esta é a minha mala.' },
      },
      {
        gloss: 'a viagem',
        en: { term: 'trip', example: 'The trip was long.', translation: 'A viagem foi longa.' },
        es: { term: 'el viaje', example: 'El viaje fue largo.', translation: 'A viagem foi longa.' },
      },
    ],
  },
  {
    title: 'O primeiro café',
    reading: {
      title: 'O café errado',
      premise:
        'Primeira manhã. O viajante entra num café cheio e não sabe como pedir. Ouve a pessoa da frente e repete o mesmo pedido. Chega um café muito pequeno e muito forte. Ele bebe, gosta e pede a conta.',
      focus: 'Como cada idioma faz um pedido com educação.',
    },
    canDoId: 'pedir-algo',
    shared: 'Primeira manhã. Você pede um café e algo para comer no balcão, com educação.',
    en: {
      place: 'Café da Alberta Street',
      situation: 'A Maya te leva ao café preferido dela. A fila é longa e o barista é sério.',
    },
    es: {
      place: 'Bar da esquina, em Ruzafa',
      situation: 'A Lucía pede no balcão, de pé. Agora é a sua vez.',
    },
    words: [
      {
        gloss: 'o café',
        en: { term: 'coffee', example: 'Can I get a coffee, please?', translation: 'Me vê um café, por favor?' },
        es: { term: 'el café', example: '¿Me pones un café, por favor?', translation: 'Me vê um café, por favor?' },
      },
      {
        gloss: 'a conta',
        en: { term: 'the check', example: 'Can I have the check, please?', translation: 'Pode trazer a conta, por favor?' },
        es: { term: 'la cuenta', example: '¿Me traes la cuenta, por favor?', translation: 'Pode trazer a conta, por favor?' },
      },
      {
        gloss: 'o copo de água',
        en: { term: 'a glass of water', example: 'A glass of water, please.', translation: 'Um copo de água, por favor.' },
        es: { term: 'un vaso de agua', example: 'Un vaso de agua, por favor.', translation: 'Um copo de água, por favor.' },
      },
    ],
  },
  {
    title: 'Onde fica?',
    reading: {
      title: 'Perdido por cinco minutos',
      premise:
        'O viajante sai sozinho e se perde. Pergunta a uma senhora onde fica a estação. Ela aponta: é perto, na rua ao lado da praça. Ele anda cinco minutos, encontra a estação e a guia, que já estava esperando.',
      focus: 'Como cada idioma diz onde uma coisa está.',
    },
    canDoId: 'dizer-onde-algo-esta',
    shared: 'Você se perde a caminho da estação e precisa perguntar e entender onde as coisas ficam.',
    en: {
      place: 'Centro, perto da Pioneer Square',
      situation: 'A Maya te deixou sozinho por dez minutos. Você já não sabe onde está o trem.',
    },
    es: {
      place: 'Centro histórico, perto da catedral',
      situation: 'As ruas são estreitas e todas parecem iguais. A Lucía espera na estação.',
    },
    words: [
      {
        gloss: 'a estação',
        en: { term: 'station', example: 'The station is near the square.', translation: 'A estação fica perto da praça.' },
        es: { term: 'la estación', example: 'La estación está cerca de la plaza.', translation: 'A estação fica perto da praça.' },
      },
      {
        gloss: 'a rua',
        en: { term: 'street', example: 'The café is on this street.', translation: 'O café fica nesta rua.' },
        es: { term: 'la calle', example: 'El café está en esta calle.', translation: 'O café fica nesta rua.' },
      },
      {
        gloss: 'perto',
        en: { term: 'near', example: 'Is it near here?', translation: 'Fica perto daqui?' },
        es: { term: 'cerca', example: '¿Está cerca de aquí?', translation: 'Fica perto daqui?' },
      },
    ],
  },
  {
    title: 'Quanto custa?',
    reading: {
      title: 'Seis laranjas',
      premise:
        'Dia de feira. O viajante quer levar laranjas e uma lembrança. Pergunta o preço de tudo. As laranjas são baratas e a lembrança é cara. Ele conta o dinheiro, compra seis laranjas e deixa a lembrança para outro dia.',
      focus: 'Como cada idioma fala de quantidade e de preço.',
    },
    canDoId: 'falar-de-quantidade',
    shared: 'Dia de feira. Você conta, pergunta o preço e compra frutas e lembranças.',
    en: {
      place: 'Portland Saturday Market',
      situation: 'Barracas de artesanato à beira do rio. A Maya avisou: leve dinheiro.',
    },
    es: {
      place: 'Mercado Central',
      situation: 'A Lucía ensina a regra: primeiro se olha, depois se pergunta o preço.',
    },
    words: [
      {
        gloss: 'o preço',
        en: { term: 'price', example: 'What is the price?', translation: 'Qual é o preço?' },
        es: { term: 'el precio', example: '¿Cuál es el precio?', translation: 'Qual é o preço?' },
      },
      {
        gloss: 'o dinheiro',
        en: { term: 'money', example: 'I have no money with me.', translation: 'Estou sem dinheiro aqui.' },
        es: { term: 'el dinero', example: 'No llevo dinero.', translation: 'Estou sem dinheiro aqui.' },
      },
      {
        gloss: 'barato',
        en: { term: 'cheap', example: 'The oranges are cheap.', translation: 'As laranjas estão baratas.' },
        es: { term: 'barato', example: 'Las naranjas están baratas.', translation: 'As laranjas estão baratas.' },
      },
    ],
  },
  {
    title: 'Com fome',
    reading: {
      title: 'O prato enorme',
      premise:
        'Hora do almoço, e o viajante está com muita fome. Não conhece nenhum prato do cardápio. Pergunta à guia o que ela recomenda e o que vem no prato. Ela escolhe por ele. O prato é enorme, e ele come tudo.',
      focus: 'Como cada idioma monta uma pergunta aberta.',
    },
    canDoId: 'perguntar-o-que',
    shared: 'Hora do almoço. Você pergunta o que recomendam, o que vem no prato e quanto demora.',
    en: {
      place: 'Food carts da 10th Avenue',
      situation: 'Centenas de carrinhos de comida. A Maya quer que você escolha sozinho.',
    },
    es: {
      place: 'Arrocería na praia',
      situation: 'A Lucía pediu paella. Você quer saber o que vem nela antes de aceitar.',
    },
    words: [
      {
        gloss: 'a comida',
        en: { term: 'food', example: 'What food do you recommend?', translation: 'Que comida você recomenda?' },
        es: { term: 'la comida', example: '¿Qué comida me recomiendas?', translation: 'Que comida você recomenda?' },
      },
      {
        gloss: 'o prato',
        en: { term: 'dish', example: 'What is in this dish?', translation: 'O que vem neste prato?' },
        es: { term: 'el plato', example: '¿Qué lleva este plato?', translation: 'O que vem neste prato?' },
      },
      {
        gloss: 'a carne',
        en: { term: 'meat', example: 'Does it have meat?', translation: 'Tem carne?' },
        es: { term: 'la carne', example: '¿Lleva carne?', translation: 'Tem carne?' },
      },
    ],
  },
  {
    title: 'Não entendi',
    reading: {
      title: 'A palavra no papel',
      premise:
        'Uma pessoa simpática conta uma história longa e fala muito rápido. O viajante não entende. Pede para ela repetir, mais devagar. Ainda falta uma palavra, e ele pede para ela escrever. Lê a palavra no papel, entende, e os dois riem.',
      focus: 'Como cada idioma pede um favor com educação.',
    },
    canDoId: 'pedir-um-favor',
    shared: 'Falam rápido demais. Você pede para repetir, falar mais devagar e escrever a palavra.',
    en: {
      place: 'Livraria Powell’s',
      situation: 'O vendedor explica onde fica a seção de guias. Você pega metade.',
    },
    es: {
      place: 'Horchatería de Alboraya',
      situation: 'A dona da horchatería conta uma história inteira. Você não pega nada.',
    },
    words: [
      {
        gloss: 'entender',
        en: { term: 'to understand', example: "I don't understand.", translation: 'Eu não entendo.' },
        es: { term: 'entender', example: 'No entiendo.', translation: 'Eu não entendo.' },
      },
      {
        gloss: 'devagar',
        en: { term: 'slowly', example: 'Can you speak slowly, please?', translation: 'Pode falar devagar, por favor?' },
        es: { term: 'despacio', example: '¿Puedes hablar despacio, por favor?', translation: 'Pode falar devagar, por favor?' },
      },
      {
        gloss: 'a palavra',
        en: { term: 'word', example: 'Can you write the word?', translation: 'Pode escrever a palavra?' },
        es: { term: 'la palabra', example: '¿Puedes escribir la palabra?', translation: 'Pode escrever a palavra?' },
      },
    ],
  },
  {
    title: 'O primeiro veredito',
    reading: {
      title: 'Uma semana',
      premise:
        'Fim da primeira semana. O viajante senta para olhar a cidade no fim da tarde. A guia pergunta do que ele gostou. Ele gosta da comida, das pessoas e da cidade. Não gosta da chuva nem de acordar cedo. Escreve tudo no caderno.',
      focus: 'Como cada idioma diz do que alguém gosta e do que não gosta.',
    },
    canDoId: 'dizer-que-gosto',
    shared: 'Fim da primeira semana. Você diz do que gostou e do que não gostou em cada cidade.',
    en: {
      place: 'Mirante do Mount Tabor',
      situation: 'Pôr do sol sobre a cidade. A Maya quer saber: do que você gostou?',
    },
    es: {
      place: 'Praia da Malvarrosa',
      situation: 'Pés na areia, fim de tarde. A Lucía cobra o veredito da semana.',
    },
    words: [
      {
        gloss: 'a cidade',
        en: { term: 'city', example: 'I like this city.', translation: 'Eu gosto desta cidade.' },
        es: { term: 'la ciudad', example: 'Me gusta esta ciudad.', translation: 'Eu gosto desta cidade.' },
      },
      {
        gloss: 'a praia',
        en: { term: 'beach', example: 'I like the beach.', translation: 'Eu gosto da praia.' },
        es: { term: 'la playa', example: 'Me gusta la playa.', translation: 'Eu gosto da praia.' },
      },
      {
        gloss: 'a chuva',
        en: { term: 'rain', example: "I don't like the rain.", translation: 'Eu não gosto da chuva.' },
        es: { term: 'la lluvia', example: 'No me gusta la lluvia.', translation: 'Eu não gosto da chuva.' },
      },
    ],
  },
]);

export const SCENES: Scene[] = [...CHAPTER_1];

/** A cena de uma fase da jornada, ou null se a fase ainda nao tem cena escrita. */
export function sceneAt(faseIndex: number): Scene | null {
  const chapterIndex = Math.floor(faseIndex / FASES_PER_CHAPTER);
  const step = faseIndex % FASES_PER_CHAPTER;
  return SCENES.find((s) => s.chapter === chapterIndex && s.step === step) ?? null;
}

/** O lado da cena num idioma; idioma fora da historia nao tem cena. */
export function sceneSide(scene: Scene, languageCode: string): SceneSide | null {
  return languageCode === 'en' ? scene.en : languageCode === 'es' ? scene.es : null;
}

/**
 * A cena, em texto, para um prompt de UM idioma.
 *
 * Vai sem acento de proposito, como o resto dos prompts. A ultima linha e a que
 * importa: sem ela o modelo usa a cena como tema de redacao e enche o nivel A1
 * de vocabulario de guia turistico.
 */
export function sceneBrief(scene: Scene, languageCode: string): string | null {
  const side = sceneSide(scene, languageCode);
  if (!side) return null;
  return [
    `O aluno e o protagonista de uma historia: um viajante brasileiro que escreve um guia de duas cidades.`,
    `Hoje ele esta em ${side.city}, com ${side.guide}, a guia local e amiga dele.`,
    `LUGAR: ${side.place}. ${side.situation}`,
    `O QUE ACONTECE ("voce" e o viajante): ${scene.shared}`,
    `Todo o conteudo deve se passar NESTA cena, com ${side.guide} e o viajante (trate-o por "voce", sem nome).`,
    `A cena e cenario, nao assunto: mantenha o vocabulario no nivel do aluno e nao invente nomes proprios alem de ${side.guide} e do lugar.`,
  ].join('\n');
}

/** A cena para um prompt que escreve os DOIS idiomas de uma vez (can-do). */
export function sceneBriefShared(scene: Scene): string {
  return [
    `As frases fazem parte de uma historia: um viajante brasileiro escreve um guia de duas cidades.`,
    `SITUACAO DE HOJE ("voce" e o viajante): ${scene.shared}`,
    `Em ingles ele esta em Portland com Maya (${scene.en.place}); em espanhol, em Valencia com Lucia (${scene.es.place}).`,
    `Todas as frases devem ser coisas que o viajante diria ou ouviria NESTA situacao, e precisam servir nas duas cidades:`,
    `nao cite nome de cidade, de lugar ou de pessoa dentro das frases.`,
  ].join('\n');
}

/** O que a tela recebe: o suficiente para situar o exercicio, sem as palavras. */
export function publicScene(scene: Scene) {
  return {
    key: scene.key,
    chapter: scene.chapter,
    step: scene.step,
    title: scene.title,
    shared: scene.shared,
    en: scene.en,
    es: scene.es,
  };
}
