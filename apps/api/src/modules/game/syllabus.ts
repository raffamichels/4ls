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

/*
 * Dos capitulos 2 em diante as cenas sao escritas em forma compacta: os mesmos
 * campos do capitulo 1, na ordem dos parametros de `scene` e `word`.
 */

function word(gloss: string, enTerm: string, enExample: string, esTerm: string, esExample: string, translation: string): SceneWord {
  return {
    gloss,
    en: { term: enTerm, example: enExample, translation },
    es: { term: esTerm, example: esExample, translation },
  };
}

function scene(
  title: string,
  canDoId: string,
  shared: string,
  en: [place: string, situation: string],
  es: [place: string, situation: string],
  reading: [title: string, premise: string, focus: string],
  words: SceneWord[],
): SceneInput {
  return {
    title,
    canDoId,
    shared,
    en: { place: en[0], situation: en[1] },
    es: { place: es[0], situation: es[1] },
    reading: { title: reading[0], premise: reading[1], focus: reading[2] },
    words,
  };
}

/** Capitulo 2 -- A rotina (A1 para A2). Viver um dia inteiro na cidade. */
const CHAPTER_2 = chapter(2, [
  scene(
    'Que horas abre?',
    'falar-de-horario',
    'Você quer comprar pão cedo e precisa saber a que horas a loja abre e fecha.',
    ['Padaria da Division Street', 'A Maya acorda cedo e te arrasta para a padaria. Ainda está fechada.'],
    ['Forno do bairro do Carmen', 'A Lucía chega às duas da tarde. A porta está fechada até as cinco.'],
    [
      'A porta fechada',
      'O viajante chega a uma padaria e a porta está fechada. Ele lê o papel na porta: a loja abre às seis e fecha às duas. Ele olha o relógio e espera dez minutos. A porta abre, e o pão ainda está quente.',
      'Como cada idioma diz a hora e o horário de abrir e fechar.',
    ],
    [
      word('aberto', 'open', 'The bakery is open.', 'abierto', 'La panadería está abierta.', 'A padaria está aberta.'),
      word('fechado', 'closed', 'The shop is closed.', 'cerrado', 'La tienda está cerrada.', 'A loja está fechada.'),
      word('cedo', 'early', 'I wake up early.', 'temprano', 'Me despierto temprano.', 'Eu acordo cedo.'),
    ],
  ),
  scene(
    'De ônibus',
    'perguntar-sim-nao',
    'Você precisa ir ao centro e pergunta se aquele ônibus passa lá.',
    ['Ponto do bonde, na Hawthorne', 'A Maya foi de bicicleta. Você fica no ponto, sozinho, com um mapa.'],
    ['Parada da Plaza del Ayuntamiento', 'A Lucía te deixa na parada e diz: pergunta ao motorista.'],
    [
      'O ônibus certo',
      'O viajante está no ponto e chegam dois ônibus. Ele não sabe qual vai para o centro. Pergunta a uma senhora, e ela diz que é o segundo. Ele sobe, paga a passagem e senta perto da janela.',
      'Como cada idioma faz uma pergunta de sim ou não.',
    ],
    [
      word('o ônibus', 'bus', 'Does this bus go downtown?', 'el autobús', '¿Este autobús va al centro?', 'Este ônibus vai para o centro?'),
      word('a passagem', 'ticket', 'Is the ticket expensive?', 'el billete', '¿El billete es caro?', 'A passagem é cara?'),
      word('o centro', 'downtown', 'Do you live downtown?', 'el centro', '¿Vives en el centro?', 'Você mora no centro?'),
    ],
  ),
  scene(
    'Como está o tempo?',
    'descrever-algo',
    'Você olha pela janela e fala do tempo antes de decidir o que vestir.',
    ['Ponte de Burnside, na garoa', 'Chove fino. A Maya está sem guarda-chuva e nem liga.'],
    ['Jardins do Turia, ao sol', 'Sol forte às dez da manhã. A Lucía já está de óculos escuros.'],
    [
      'O casaco errado',
      'O viajante sai de manhã com um casaco grosso. Ao meio-dia faz calor e o casaco pesa. À tarde o tempo muda de novo e ele fica feliz com o casaco. Ele aprende a olhar o céu antes de sair.',
      'Como cada idioma descreve o tempo e como uma coisa é.',
    ],
    [
      word('o sol', 'sun', 'The sun is strong today.', 'el sol', 'El sol está fuerte hoy.', 'O sol está forte hoje.'),
      word('frio', 'cold', 'It is cold this morning.', 'frío', 'Hace frío esta mañana.', 'Está frio esta manhã.'),
      word('o casaco', 'jacket', 'My jacket is wet.', 'la chaqueta', 'Mi chaqueta está mojada.', 'Meu casaco está molhado.'),
    ],
  ),
  scene(
    'Na feira',
    'dizer-o-que-quero',
    'Você compra fruta na feira e diz o que quer e quanto quer.',
    ['Feira de produtores da PSU', 'A Maya te manda escolher as frutas vermelhas sozinho.'],
    ['Banca de frutas em Ruzafa', 'A Lucía conhece a dona da banca. Você é quem pede.'],
    [
      'Meio quilo',
      'O viajante quer comprar fruta para a semana. Ele pede meio quilo de laranjas e um pouco de morangos. A vendedora pergunta se ele quer mais alguma coisa. Ele diz que não, paga e leva a sacola cheia.',
      'Como cada idioma diz o que a pessoa quer, com educação.',
    ],
    [
      word('a laranja', 'orange', "I'd like half a kilo of oranges.", 'la naranja', 'Quería medio kilo de naranjas.', 'Queria meio quilo de laranjas.'),
      word('a sacola', 'bag', "I'd like a bag, please.", 'la bolsa', 'Quería una bolsa, por favor.', 'Queria uma sacola, por favor.'),
      word('fresco', 'fresh', 'I want fresh fruit.', 'fresco', 'Quiero fruta fresca.', 'Eu quero fruta fresca.'),
    ],
  ),
  scene(
    'Fazendo planos',
    'falar-de-planos',
    'Vocês combinam o fim de semana: você diz o que vai fazer no sábado e no domingo.',
    ['Entrada da trilha do Forest Park', 'A Maya já decidiu: trilha no sábado. Falta você dizer que vai.'],
    ['Varanda da família da Lucía', 'A Lucía planeja o domingo: praia e paella. A avó já conta com você.'],
    [
      'Sábado e domingo',
      'O viajante faz planos para o fim de semana. No sábado ele vai caminhar de manhã e descansar à tarde. No domingo vai almoçar com amigos. Ele escreve tudo num papel, porque sempre esquece os planos.',
      'Como cada idioma fala do que a pessoa vai fazer.',
    ],
    [
      word('o fim de semana', 'weekend', 'What are you doing this weekend?', 'el fin de semana', '¿Qué haces este fin de semana?', 'O que você vai fazer neste fim de semana?'),
      word('amanhã', 'tomorrow', "I'm going to rest tomorrow.", 'mañana', 'Mañana voy a descansar.', 'Amanhã eu vou descansar.'),
      word('juntos', 'together', "We're going to eat together.", 'juntos', 'Vamos a comer juntos.', 'Vamos comer juntos.'),
    ],
  ),
  scene(
    'Ontem',
    'falar-do-passado',
    'Você conta o que fez ontem: aonde foi, o que comeu, quanto andou.',
    ['Banco do Laurelhurst Park', 'A Maya senta, cruza os braços e diz: me conta tudo, em inglês.'],
    ['Terraza na Plaza de la Virgen', 'A Lucía pede dois cafés e espera a sua história de ontem.'],
    [
      'O dia de ontem',
      'Ontem o viajante andou muito. De manhã visitou um mercado e comprou pão. À tarde caminhou até o rio e tirou fotos. À noite chegou cansado, jantou pouco e dormiu cedo.',
      'Como cada idioma conta o que já aconteceu.',
    ],
    [
      word('ontem', 'yesterday', 'Yesterday I walked a lot.', 'ayer', 'Ayer caminé mucho.', 'Ontem eu caminhei muito.'),
      word('cansado', 'tired', 'I was tired last night.', 'cansado', 'Anoche estaba cansado.', 'Ontem à noite eu estava cansado.'),
      word('a foto', 'photo', 'I took a photo of the river.', 'la foto', 'Hice una foto del río.', 'Tirei uma foto do rio.'),
    ],
  ),
  scene(
    'O segundo veredito',
    'dizer-o-que-faco',
    'Duas semanas. Você descreve a sua rotina na cidade: o que faz de manhã, à tarde e à noite.',
    ['Varanda da casa da Maya', 'Fim de tarde. A Maya quer saber como é o seu dia aqui.'],
    ['Terraço do prédio da Lucía', 'Noite quente. A Lucía pergunta se você já tem rotina de valenciano.'],
    [
      'Um dia comum',
      'O viajante já tem uma rotina. Toda manhã ele toma café no mesmo lugar e lê as notícias. Depois trabalha no guia até a tarde. À noite caminha pelo bairro e cumprimenta os vizinhos.',
      'Como cada idioma descreve o que a pessoa faz todo dia.',
    ],
    [
      word('a manhã', 'morning', 'I work in the morning.', 'la mañana', 'Trabajo por la mañana.', 'Eu trabalho de manhã.'),
      word('o bairro', 'neighborhood', 'I like this neighborhood.', 'el barrio', 'Me gusta este barrio.', 'Eu gosto deste bairro.'),
      word('o vizinho', 'neighbor', 'My neighbor is friendly.', 'el vecino', 'Mi vecino es simpático.', 'Meu vizinho é simpático.'),
    ],
  ),
]);

/** Capitulo 3 -- Gente (A2). Conhecer quem mora nas duas cidades. */
const CHAPTER_3 = chapter(3, [
  scene(
    'Minha família',
    'dizer-de-quem-e',
    'Você mostra fotos e diz quem é quem na sua família.',
    ['Food cart do irmão da Maya', 'O irmão da Maya te dá um taco e pergunta da sua família.'],
    ['Almoço de domingo na casa da avó', 'Doze pessoas à mesa. Todo mundo quer ver as suas fotos.'],
    [
      'A foto da carteira',
      'O viajante leva uma foto antiga na carteira. Nela estão a mãe, o irmão e a avó dele. Ele mostra a foto aos novos amigos e diz o nome de cada um. Todos acham que ele parece com a avó.',
      'Como cada idioma diz de quem é uma coisa ou uma pessoa.',
    ],
    [
      word('a família', 'family', 'My family lives in Brazil.', 'la familia', 'Mi familia vive en Brasil.', 'Minha família mora no Brasil.'),
      word('o irmão', 'brother', 'This is my brother.', 'el hermano', 'Este es mi hermano.', 'Este é o meu irmão.'),
      word('a avó', 'grandmother', 'Her grandmother cooks very well.', 'la abuela', 'Su abuela cocina muy bien.', 'A avó dela cozinha muito bem.'),
    ],
  ),
  scene(
    'Do que você gosta?',
    'comparar-duas-coisas',
    'Vocês falam de gostos e você compara: do que gosta mais, o que acha melhor.',
    ['Loja de discos na Mississippi Avenue', 'A Maya mostra dois discos e exige que você escolha um.'],
    ['Baile na Plaza del Carmen', 'Música alta. A Lucía pergunta se você prefere dançar ou olhar.'],
    [
      'Dois discos',
      'O viajante entra numa loja de música com pouco dinheiro. Ele gosta de dois discos, mas só pode levar um. O primeiro é mais barato e o segundo é mais bonito. Ele escuta os dois e leva o mais alegre.',
      'Como cada idioma compara duas coisas.',
    ],
    [
      word('a música', 'music', 'I love music.', 'la música', 'Me encanta la música.', 'Eu adoro música.'),
      word('melhor', 'better', 'This song is better.', 'mejor', 'Esta canción es mejor.', 'Esta canção é melhor.'),
      word('dançar', 'to dance', 'I prefer to dance.', 'bailar', 'Prefiero bailar.', 'Eu prefiro dançar.'),
    ],
  ),
  scene(
    'Ao telefone',
    'dizer-o-que-esta-acontecendo',
    'Você liga e diz o que está fazendo agora e onde está.',
    ['Ligação de dentro do trem MAX', 'O trem está cheio e o sinal cai. A Maya pergunta onde você está.'],
    ['Ligação da Calle Colón', 'Rua barulhenta. A Lucía liga e quer saber se você já está chegando.'],
    [
      'A ligação que cai',
      'O viajante está no trem e o telefone toca. Ele atende e diz que está chegando, mas a ligação cai. Ele liga de novo e fala mais alto. As pessoas do trem olham, e ele ri sem graça.',
      'Como cada idioma diz o que está acontecendo agora.',
    ],
    [
      word('o telefone', 'phone', 'My phone is ringing.', 'el teléfono', 'Mi teléfono está sonando.', 'Meu telefone está tocando.'),
      word('agora', 'now', "I'm arriving now.", 'ahora', 'Estoy llegando ahora.', 'Estou chegando agora.'),
      word('ouvir', 'to hear', 'Can you hear me?', 'oír', '¿Me oyes?', 'Está me ouvindo?'),
    ],
  ),
  scene(
    'Um convite',
    'convidar',
    'Você recebe um convite e responde; depois é você quem convida.',
    ['Noite de jogos na casa da Maya', 'A sala está cheia de gente e de jogos de tabuleiro. Falta um jogador.'],
    ['Jantar às dez na casa da Lucía', 'Dez da noite e a mesa ainda está sendo posta. Chega mais gente.'],
    [
      'O convite',
      'O viajante recebe um convite para jantar na casa de amigos. Ele aceita e pergunta o que pode levar. Compra uma sobremesa no caminho. Na porta, descobre que todo mundo levou sobremesa.',
      'Como cada idioma convida alguém e responde a um convite.',
    ],
    [
      word('o jantar', 'dinner', 'Dinner is at ten.', 'la cena', 'La cena es a las diez.', 'O jantar é às dez.'),
      word('o jogo', 'game', 'Do you want to play a game?', 'el juego', '¿Quieres jugar a un juego?', 'Quer jogar um jogo?'),
      word('trazer', 'to bring', 'Can I bring something?', 'traer', '¿Puedo traer algo?', 'Posso trazer alguma coisa?'),
    ],
  ),
  scene(
    'Desculpa o atraso',
    'pedir-desculpa-e-explicar',
    'Você chega atrasado, pede desculpa e explica o motivo.',
    ['Porta do cinema Hollywood Theatre', 'Cinco minutos de atraso. A Maya olha o relógio e não sorri.'],
    ['Bar na Plaza de la Reina', 'Meia hora de atraso. A Lucía ainda nem chegou.'],
    [
      'Cinco minutos',
      'O viajante marca um encontro às sete. Ele sai de casa cedo, mas o ônibus demora. Chega cinco minutos atrasado e pede desculpa. Explica que o ônibus não veio, e o amigo ri: ele também acabou de chegar.',
      'Como cada idioma pede desculpa e explica o porquê.',
    ],
    [
      word('tarde', 'late', "Sorry I'm late.", 'tarde', 'Perdón por llegar tarde.', 'Desculpa o atraso.'),
      word('porque', 'because', "I'm late because the bus didn't come.", 'porque', 'Llego tarde porque el autobús no vino.', 'Estou atrasado porque o ônibus não veio.'),
      word('esperar', 'to wait', 'Thanks for waiting.', 'esperar', 'Gracias por esperar.', 'Obrigado por esperar.'),
    ],
  ),
  scene(
    'Concordo',
    'dar-opiniao',
    'As duas discutem qual cidade é melhor e você dá a sua opinião.',
    ['Cervejaria no bairro do Pearl', 'A Maya defende a cidade dela com números. Ela quer o seu voto.'],
    ['Horchatería, de novo', 'A Lucía defende a cidade dela com o coração. Ela também quer o seu voto.'],
    [
      'A discussão',
      'Dois amigos discutem qual é a melhor comida da cidade. Um acha que é o peixe; o outro, o arroz. Eles pedem a opinião do viajante. Ele pensa um pouco e diz que os dois têm razão, e ninguém fica satisfeito.',
      'Como cada idioma dá uma opinião e concorda ou discorda.',
    ],
    [
      word('achar', 'to think', "I think you're right.", 'creer', 'Creo que tienes razón.', 'Acho que você tem razão.'),
      word('a opinião', 'opinion', 'What is your opinion?', 'la opinión', '¿Cuál es tu opinión?', 'Qual é a sua opinião?'),
      word('concordar', 'to agree', "I don't agree.", 'estar de acuerdo', 'No estoy de acuerdo.', 'Eu não concordo.'),
    ],
  ),
  scene(
    'O terceiro veredito',
    'combinar-encontro',
    'Três semanas. Agora é você quem marca o encontro: dia, hora e lugar.',
    ['Praça da Pioneer Courthouse', 'A Maya diz que hoje quem organiza a saída é você.'],
    ['Torres de Serranos', 'A Lucía espera que você diga onde e a que horas.'],
    [
      'O encontro marcado',
      'O viajante quer reunir os amigos novos. Ele escolhe um lugar no centro e marca para sábado, às oito. Escreve a mensagem três vezes antes de enviar. No sábado, todos chegam, e ele chega por último.',
      'Como cada idioma combina hora e lugar com alguém.',
    ],
    [
      word('o amigo', 'friend', 'I have friends here now.', 'el amigo', 'Ahora tengo amigos aquí.', 'Agora eu tenho amigos aqui.'),
      word('o sábado', 'Saturday', "Let's meet on Saturday.", 'el sábado', 'Quedamos el sábado.', 'Vamos nos encontrar no sábado.'),
      word('a praça', 'square', 'See you at the square at eight.', 'la plaza', 'Nos vemos en la plaza a las ocho.', 'A gente se vê na praça às oito.'),
    ],
  ),
]);

/** Capitulo 4 -- Imprevistos (A2). Resolver o que da errado. */
const CHAPTER_4 = chapter(4, [
  scene(
    'Perdi a mochila',
    'negar',
    'Sua mochila sumiu. Você diz o que não encontra e o que não está nela.',
    ['Achados e perdidos da Union Station', 'A Maya te leva ao balcão. O funcionário pergunta o que você perdeu.'],
    ['Objetos perdidos da prefeitura', 'A Lucía fala rápido com a atendente. Depois é com você.'],
    [
      'A mochila',
      'O viajante acorda e não encontra a mochila. Ela não está no quarto nem na cozinha. Ele não lembra onde a deixou. Volta ao café de ontem, e a mochila não está lá também.',
      'Como cada idioma diz que não.',
    ],
    [
      word('a mochila', 'backpack', "I can't find my backpack.", 'la mochila', 'No encuentro mi mochila.', 'Não encontro a minha mochila.'),
      word('perder', 'to lose', "I don't want to lose my passport.", 'perder', 'No quiero perder mi pasaporte.', 'Não quero perder o meu passaporte.'),
      word('a chave', 'key', "The key isn't here.", 'la llave', 'La llave no está aquí.', 'A chave não está aqui.'),
    ],
  ),
  scene(
    'Na farmácia',
    'dizer-o-que-sinto',
    'Você não está bem e explica na farmácia o que sente.',
    ['Farmácia da Hawthorne', 'A Maya aposta que foi café demais. O farmacêutico espera você falar.'],
    ['Farmácia de plantão', 'A Lucía acha que foi o sol. A farmacêutica pergunta o que você sente.'],
    [
      'Dor de cabeça',
      'O viajante acorda com dor de cabeça e muito sono. Ele vai a uma farmácia e explica o que sente. A farmacêutica pergunta se ele bebeu água ontem. Ele pensa e descobre que só bebeu café.',
      'Como cada idioma diz o que a pessoa sente no corpo.',
    ],
    [
      word('a cabeça', 'head', 'My head hurts.', 'la cabeza', 'Me duele la cabeza.', 'Minha cabeça dói.'),
      word('o remédio', 'medicine', 'I need some medicine.', 'la medicina', 'Necesito una medicina.', 'Preciso de um remédio.'),
      word('doente', 'sick', 'I feel sick today.', 'enfermo', 'Hoy me siento enfermo.', 'Hoje eu me sinto doente.'),
    ],
  ),
  scene(
    'Pode me ajudar?',
    'dizer-que-preciso',
    'Você precisa de ajuda de um desconhecido e diz do que precisa.',
    ['Balcão de informações do centro', 'A Maya fica de longe, de propósito. Você pede ajuda sozinho.'],
    ['Posto de turismo da Plaza de la Reina', 'A Lucía finge que não te conhece. É a sua vez de pedir.'],
    [
      'O desconhecido',
      'O viajante está perdido e sem bateria no telefone. Ele precisa chegar ao hotel antes da noite. Pede ajuda a um desconhecido, que desenha um mapa num papel. Com o papel na mão, ele chega em dez minutos.',
      'Como cada idioma diz do que a pessoa precisa.',
    ],
    [
      word('a ajuda', 'help', 'I need help, please.', 'la ayuda', 'Necesito ayuda, por favor.', 'Preciso de ajuda, por favor.'),
      word('o mapa', 'map', 'I need a map of the city.', 'el mapa', 'Necesito un mapa de la ciudad.', 'Preciso de um mapa da cidade.'),
      word('a bateria', 'battery', 'My phone has no battery.', 'la batería', 'Mi teléfono no tiene batería.', 'Meu telefone está sem bateria.'),
    ],
  ),
  scene(
    'Tem um problema',
    'dizer-que-existe',
    'Há um problema no seu quarto e você avisa a recepção, com firmeza e educação.',
    ['Recepção do hostel', 'A Maya ensina: educado, mas firme. O recepcionista ouve.'],
    ['Recepção da pensão', 'A Lucía ensina: com um sorriso, mas diga. A dona da pensão ouve.'],
    [
      'O quarto 12',
      'O viajante entra no quarto e há um problema: não há água quente e há um barulho na janela. Ele desce e avisa a recepção com calma. A recepcionista pede desculpa e troca o quarto. No quarto novo há até uma vista bonita.',
      'Como cada idioma diz que existe ou não existe alguma coisa.',
    ],
    [
      word('o quarto', 'room', "There's a problem with my room.", 'la habitación', 'Hay un problema con mi habitación.', 'Tem um problema com o meu quarto.'),
      word('o barulho', 'noise', "There's a lot of noise.", 'el ruido', 'Hay mucho ruido.', 'Tem muito barulho.'),
      word('a janela', 'window', "There isn't a window.", 'la ventana', 'No hay ventana.', 'Não tem janela.'),
    ],
  ),
  scene(
    'Mudando de plano',
    'pedir-permissao',
    'Seus planos mudaram e você pergunta se pode trocar a passagem.',
    ['Guichê da Union Station', 'A Maya diz que plano bom é o que muda. O atendente te olha.'],
    ['Guichê da estação Joaquín Sorolla', 'A Lucía quer que você fique mais um dia. Falta trocar o bilhete.'],
    [
      'Mais um dia',
      'O viajante tem passagem para amanhã, mas quer ficar mais um dia. Ele vai ao guichê e pergunta se pode trocar a data. A atendente diz que sim, com uma pequena taxa. Ele paga e sai contente.',
      'Como cada idioma pergunta se pode fazer alguma coisa.',
    ],
    [
      word('trocar', 'to change', 'Can I change my ticket?', 'cambiar', '¿Puedo cambiar mi billete?', 'Posso trocar a minha passagem?'),
      word('a data', 'date', 'Can I choose another date?', 'la fecha', '¿Puedo elegir otra fecha?', 'Posso escolher outra data?'),
      word('pagar', 'to pay', 'Can I pay by card?', 'pagar', '¿Puedo pagar con tarjeta?', 'Posso pagar com cartão?'),
    ],
  ),
  scene(
    'Deu certo',
    'contar-o-que-aconteceu',
    'Tudo se resolveu e você conta a história inteira, na ordem.',
    ['Mesa do café da Alberta Street', 'De volta ao café do primeiro dia. A Maya quer a história completa.'],
    ['Cozinha da avó da Lucía', 'A mochila estava aqui o tempo todo. A avó quer ouvir tudo.'],
    [
      'A história inteira',
      'Primeiro o viajante perdeu a mochila. Depois procurou no café, na estação e no hotel. No fim, um amigo ligou: a mochila estava na casa da avó dele. O viajante riu, agradeceu e foi buscá-la.',
      'Como cada idioma conta uma história na ordem em que aconteceu.',
    ],
    [
      word('primeiro', 'first', 'First I lost my backpack.', 'primero', 'Primero perdí mi mochila.', 'Primeiro eu perdi a minha mochila.'),
      word('depois', 'then', 'Then I looked everywhere.', 'después', 'Después busqué por todas partes.', 'Depois eu procurei em todo lugar.'),
      word('encontrar', 'to find', 'In the end I found it.', 'encontrar', 'Al final la encontré.', 'No fim eu a encontrei.'),
    ],
  ),
  scene(
    'O quarto veredito',
    'dizer-o-que-sei-fazer',
    'Um mês. Você diz o que já consegue fazer sozinho nas duas línguas.',
    ['Margem do rio Willamette', 'Pôr do sol na ponte. A Maya pergunta o que você já sabe fazer em inglês.'],
    ['Cidade das Artes e das Ciências', 'Noite clara. A Lucía pergunta o que você já sabe fazer em espanhol.'],
    [
      'Um mês depois',
      'Há um mês o viajante não conseguia pedir um café. Agora ele sabe perguntar o caminho, comprar na feira e resolver problemas. Ainda erra muitas palavras. Mas já consegue rir dos próprios erros nas duas línguas.',
      'Como cada idioma diz o que a pessoa sabe ou consegue fazer.',
    ],
    [
      word('sozinho', 'alone', 'Now I can travel alone.', 'solo', 'Ahora puedo viajar solo.', 'Agora eu consigo viajar sozinho.'),
      word('falar', 'to speak', 'I can speak a little.', 'hablar', 'Sé hablar un poco.', 'Eu sei falar um pouco.'),
      word('o erro', 'mistake', 'I still make mistakes.', 'el error', 'Todavía cometo errores.', 'Eu ainda cometo erros.'),
    ],
  ),
]);

export const SCENES: Scene[] = [...CHAPTER_1, ...CHAPTER_2, ...CHAPTER_3, ...CHAPTER_4];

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
