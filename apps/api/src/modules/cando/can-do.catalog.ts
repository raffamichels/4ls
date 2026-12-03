/**
 * As "can-dos": o que o aluno consegue DIZER, descrito em portugues.
 *
 * Esta e a unidade que faltava no produto. O catalogo de estrutura organiza o
 * estudo por regra de UM idioma -- "o verbo alemao na segunda posicao", "o
 * gustar espanhol" --, e por isso os quatro idiomas recebiam, no mesmo dia,
 * aulas sobre assuntos sem nenhuma relacao entre si. Nao havia como comparar.
 *
 * A can-do inverte o eixo: a unidade passa a ser uma FUNCAO comunicativa em
 * portugues ("como digo onde algo esta?"), e cada idioma mostra como resolve
 * aquela mesma funcao. E o que permite ver as quatro respostas lado a lado.
 *
 * Tres decisoes, todas vindas da pesquisa:
 *
 * 1. A ABSTRACAO COMPARTILHADA E A FUNCAO, NUNCA A CATEGORIA GRAMATICAL.
 *    Nada de tratar "dativo" como um conceito unico entre alemao e russo: eles
 *    marcam caso em lugares diferentes e o russo ainda tem instrumental e
 *    preposicional, que o alemao nao tem. O que se compartilha e "a quem se
 *    da", "o instrumento com que se faz" -- dito em portugues --, e cada idioma
 *    mapeia isso para o proprio caso. Celula vazia quando nao ha contraparte e
 *    honesto e instrutivo.
 *
 * 2. AS COLUNAS SAO AS MESMAS NOS QUATRO IDIOMAS (sentence builders, Conti).
 *    E justamente a diferenca de ORDEM entre as colunas que ensina o contraste:
 *    ver QUEM/ACAO/ONDE preenchido em aleman e em russo mostra a regra sem
 *    precisar enuncia-la.
 *
 * 3. O CONTRASTE MAIS PERIGOSO DELE E PORTUGUES-ESPANHOL, nao alemao-russo.
 *    A lingua tipologicamente proxima e a que vaza. Por isso as notas do
 *    espanhol destacam a armadilha em vez de esconde-la.
 *
 * O texto das frases nao vive aqui: vem da geracao (fora do horario de estudo,
 * ver `warm-content.ts`), que recebe esta can-do como enunciado e devolve as
 * mesmas frases realizadas nos quatro idiomas.
 */

export type CanDoLevel = 'A1' | 'A2' | 'B1';

export interface CanDoNote {
  languageCode: string;
  /** O que este idioma exige aqui e o portugues nao exige. */
  note: string;
  /** O erro que um falante de portugues comete neste ponto, se houver. */
  trap?: string;
}

export interface CanDo {
  id: string;
  /** A funcao, do ponto de vista de quem quer falar. */
  question: string;
  /** O que ele sai sabendo fazer. */
  goal: string;
  level: CanDoLevel;
  /**
   * As colunas da tabela de montagem, em portugues. Mesmas colunas nos quatro
   * idiomas -- a ordem em que cada um as preenche e a licao.
   */
  columns: string[];
  notes: CanDoNote[];
}

export const CAN_DOS: CanDo[] = [
  {
    id: 'apresentar-se',
    question: 'Como digo quem eu sou?',
    goal: 'Dizer seu nome, sua nacionalidade e o que você faz.',
    level: 'A1',
    columns: ['QUEM', 'SER', 'O QUÊ'],
    notes: [
      { languageCode: 'en', note: 'O verbo "to be" é obrigatório e muda de forma: I am, he is.' },
      {
        languageCode: 'es',
        note: 'O sujeito costuma ser omitido: "soy brasileño", não "yo soy brasileño".',
        trap: 'Ser e estar existem nos dois idiomas, mas nem sempre no mesmo lugar que no português.',
      },
      {
        languageCode: 'de',
        note: 'O verbo fica sempre na segunda posição, mesmo quando a frase começa por outra coisa.',
      },
      {
        languageCode: 'ru',
        note: 'No presente não existe verbo "ser": diz-se literalmente "eu brasileiro".',
        trap: 'A vontade de colocar um verbo ali é forte — e deixa a frase errada.',
      },
    ],
  },
  {
    id: 'dizer-onde-algo-esta',
    question: 'Como digo onde algo está?',
    goal: 'Localizar uma coisa ou uma pessoa no espaço.',
    level: 'A1',
    columns: ['O QUÊ', 'ESTAR', 'ONDE'],
    notes: [
      { languageCode: 'en', note: 'A preposição muda com o tipo de lugar: in, on, at.' },
      {
        languageCode: 'es',
        note: 'Localização pede "estar", nunca "ser".',
        trap: 'Igual ao português — este é um dos poucos pontos em que o espanhol não te trai.',
      },
      {
        languageCode: 'de',
        note: 'A preposição de lugar parado pede dativo: "in der Küche", não "in die Küche".',
        trap: 'Dizer onde algo ESTÁ e para onde algo VAI usa casos diferentes com a mesma preposição.',
      },
      {
        languageCode: 'ru',
        note: 'Lugar parado pede o caso preposicional, marcado na terminação do substantivo.',
        trap: 'O caso é marcado no fim da palavra, não num artigo — não há artigo nenhum.',
      },
    ],
  },
  {
    id: 'dizer-que-gosto',
    question: 'Como digo que gosto de alguma coisa?',
    goal: 'Falar de gosto e preferência.',
    level: 'A1',
    columns: ['QUEM GOSTA', 'VERBO', 'DO QUÊ'],
    notes: [
      { languageCode: 'en', note: 'Direto: "I like coffee". Quem gosta é o sujeito.' },
      {
        languageCode: 'es',
        note: 'A frase vira do avesso: "me gusta el café" — quem gosta vira objeto indireto.',
        trap: 'O português tem "gostar de"; o espanhol inverte os papéis. É o erro clássico do brasileiro.',
      },
      {
        languageCode: 'de',
        note: 'Depende do que se gosta: "ich mag" para coisas, "gern" colado ao verbo para ações.',
      },
      {
        languageCode: 'ru',
        note: 'Também inverte, como o espanhol: quem gosta vai para o dativo.',
        trap: 'A inversão é a mesma do espanhol — aprender uma ajuda a outra, em vez de atrapalhar.',
      },
    ],
  },
  {
    id: 'dizer-o-que-faco',
    question: 'Como digo o que estou fazendo agora?',
    goal: 'Descrever a ação do momento.',
    level: 'A1',
    columns: ['QUEM', 'AÇÃO', 'O QUÊ'],
    notes: [
      {
        languageCode: 'en',
        note: 'Ação em curso exige a forma contínua: "I am eating", não "I eat".',
        trap: 'Em português o presente simples serve para as duas coisas; em inglês, não.',
      },
      { languageCode: 'es', note: 'O presente simples já serve, como no português.' },
      {
        languageCode: 'de',
        note: 'Não existe forma contínua: o presente simples cobre "faço" e "estou fazendo".',
      },
      {
        languageCode: 'ru',
        note: 'O presente simples serve, mas o verbo escolhido já carrega se a ação é concluída ou não.',
      },
    ],
  },
  {
    id: 'pedir-algo',
    question: 'Como peço alguma coisa?',
    goal: 'Pedir um objeto ou um favor com educação.',
    level: 'A1',
    columns: ['FÓRMULA', 'O QUÊ', 'CORTESIA'],
    notes: [
      { languageCode: 'en', note: '"Could I have…" soa muito melhor que o imperativo direto.' },
      { languageCode: 'es', note: '"¿Me pones…?" e "¿Me das…?" são o uso corrente em bar e loja.' },
      {
        languageCode: 'de',
        note: 'O que se pede vai para o acusativo: "einen Kaffee, bitte".',
        trap: 'O artigo muda de forma — é nele, e não no substantivo, que o caso aparece.',
      },
      {
        languageCode: 'ru',
        note: 'O que se pede vai para o acusativo, marcado na terminação.',
        trap: '"Пожалуйста" serve para "por favor" e para "de nada" — o contexto decide.',
      },
    ],
  },
  {
    id: 'negar',
    question: 'Como digo que não?',
    goal: 'Negar uma frase inteira ou só uma parte dela.',
    level: 'A1',
    columns: ['QUEM', 'NEGAÇÃO', 'AÇÃO'],
    notes: [
      {
        languageCode: 'en',
        note: 'A negação pede um auxiliar: "I don\'t know", nunca "I not know".',
        trap: 'O português nega com uma palavra só; o inglês precisa do auxiliar.',
      },
      { languageCode: 'es', note: 'Quase igual ao português: "no" antes do verbo.' },
      {
        languageCode: 'de',
        note: 'Duas negações diferentes: "nicht" para o verbo, "kein" para substantivo.',
        trap: 'Escolher a errada é o erro mais comum do começo.',
      },
      {
        languageCode: 'ru',
        note: '"не" antes do que se nega; a dupla negação é obrigatória e correta.',
        trap: 'Em português a dupla negação soa errada — em russo é a forma certa.',
      },
    ],
  },
  {
    id: 'perguntar-sim-nao',
    question: 'Como faço uma pergunta de sim ou não?',
    goal: 'Transformar uma afirmação em pergunta.',
    level: 'A1',
    columns: ['MARCA DE PERGUNTA', 'QUEM', 'AÇÃO'],
    notes: [
      {
        languageCode: 'en',
        note: 'Toda pergunta pede um auxiliar na frente: do, does, are, can.',
        trap: 'Em português basta a entonação; em inglês a estrutura muda.',
      },
      { languageCode: 'es', note: 'Só a entonação muda, como no português.' },
      { languageCode: 'de', note: 'O verbo pula para a primeira posição: "Hast du Zeit?"' },
      {
        languageCode: 'ru',
        note: 'A ordem não muda: só a entonação, ou a partícula "ли" no registro formal.',
      },
    ],
  },
  {
    id: 'perguntar-o-que',
    question: 'Como faço uma pergunta aberta (o quê, onde, quanto)?',
    goal: 'Perguntar com palavra interrogativa e entender a resposta.',
    level: 'A1',
    columns: ['PALAVRA DE PERGUNTA', 'AUXILIAR', 'QUEM', 'AÇÃO'],
    notes: [
      {
        languageCode: 'en',
        note: 'Depois da palavra de pergunta vem o auxiliar, e só então o sujeito: "What do you recommend?"',
        trap: 'Traduzir palavra por palavra dá "What you recommend?", sem o "do".',
      },
      {
        languageCode: 'es',
        note: 'Não há auxiliar: palavra de pergunta com acento, verbo e pronto. A frase abre com "¿".',
        trap: 'O pronome vem antes do verbo: "¿Qué me recomiendas?", não "¿Qué recomiendas me?".',
      },
      {
        languageCode: 'de',
        note: 'A palavra de pergunta abre a frase e o verbo vem logo depois, na segunda posição: "Was empfehlen Sie?"',
      },
      {
        languageCode: 'ru',
        note: 'A palavra de pergunta abre a frase e nada mais muda: não há auxiliar nem inversão obrigatória.',
      },
    ],
  },
  {
    id: 'pedir-um-favor',
    question: 'Como peço para alguém fazer algo?',
    goal: 'Pedir que o outro repita, ajude ou espere, com educação.',
    level: 'A1',
    columns: ['PODER', 'QUEM', 'AÇÃO', 'CORTESIA'],
    notes: [
      {
        languageCode: 'en',
        note: '"Can" ou "could" na frente, o sujeito e o verbo sem "to": "Can you say that again?"',
        trap: 'Depois de "can" o verbo vai puro: "Can you to repeat" está errado.',
      },
      {
        languageCode: 'es',
        note: '"Poder" conjugado mais o infinitivo, sem sujeito: "¿Puedes repetir?". Com desconhecidos, "¿Puede...?".',
        trap: 'Escolher entre tú e usted muda o verbo; o português do Brasil não treina essa escolha.',
      },
      {
        languageCode: 'de',
        note: '"Können" abre a pergunta e o verbo principal vai para o fim: "Können Sie das wiederholen?"',
      },
      {
        languageCode: 'ru',
        note: 'O normal é o imperativo com "пожалуйста"; a forma mais polida usa "вы не могли бы" e o infinitivo.',
      },
    ],
  },
  {
    id: 'falar-de-quantidade',
    question: 'Como digo quantos são?',
    goal: 'Contar coisas e falar de quantidade.',
    level: 'A1',
    columns: ['QUANTOS', 'O QUÊ'],
    notes: [
      { languageCode: 'en', note: 'Distingue contável de incontável: many/much, few/little.' },
      { languageCode: 'es', note: 'Funciona como o português, com concordância de gênero.' },
      { languageCode: 'de', note: 'O substantivo fica no plural, e o plural é irregular — aprenda junto.' },
      {
        languageCode: 'ru',
        note: 'O número muda a terminação do substantivo: 1 pede uma forma, 2–4 outra, 5+ outra.',
        trap: 'É a regra que mais surpreende: contar muda a palavra contada.',
      },
    ],
  },
  {
    id: 'dizer-de-quem-e',
    question: 'Como digo de quem é uma coisa?',
    goal: 'Expressar posse.',
    level: 'A2',
    columns: ['O QUÊ', 'DE QUEM'],
    notes: [
      { languageCode: 'en', note: 'Duas formas: "John\'s car" e "the car of John" — a primeira domina.' },
      { languageCode: 'es', note: 'Sempre com "de": "el coche de Juan".' },
      { languageCode: 'de', note: 'O genitivo existe, mas na fala usa-se "von" + dativo.' },
      {
        languageCode: 'ru',
        note: 'Posse se diz com "у меня есть" — literalmente "junto a mim há".',
        trap: 'Não existe o verbo "ter" como no português: a frase inteira muda de forma.',
      },
    ],
  },
  {
    id: 'falar-do-passado',
    question: 'Como digo o que fiz ontem?',
    goal: 'Contar algo que já aconteceu.',
    level: 'A2',
    columns: ['QUEM', 'AÇÃO NO PASSADO', 'O QUÊ', 'QUANDO'],
    notes: [
      {
        languageCode: 'en',
        note: 'Passado simples para fato datado; present perfect quando a data não importa.',
        trap: 'Com "yesterday" só cabe o passado simples — nunca o present perfect.',
      },
      {
        languageCode: 'es',
        note: 'Pretérito indefinido e perfecto se dividem por região e por marcador de tempo.',
        trap: 'A divisão não é a mesma do português — é onde o brasileiro mais erra em espanhol.',
      },
      {
        languageCode: 'de',
        note: 'Na fala usa-se o Perfekt, com o particípio jogado para o fim da frase.',
        trap: 'O verbo auxiliar fica na segunda posição e o principal só aparece no fim.',
      },
      {
        languageCode: 'ru',
        note: 'O passado concorda com o GÊNERO de quem fala: "я сказал" (homem) / "я сказала" (mulher).',
        trap: 'Não é o verbo que muda por pessoa, é por gênero — nada parecido com o português.',
      },
    ],
  },
  {
    id: 'dizer-que-preciso',
    question: 'Como digo que preciso ou tenho que fazer algo?',
    goal: 'Expressar necessidade e obrigação.',
    level: 'A2',
    columns: ['QUEM', 'OBRIGAÇÃO', 'AÇÃO'],
    notes: [
      { languageCode: 'en', note: '"have to" para obrigação externa, "must" para a interna.' },
      { languageCode: 'es', note: '"tener que" + infinitivo, igual ao português.' },
      {
        languageCode: 'de',
        note: 'O verbo modal ocupa a segunda posição e o infinitivo vai para o fim.',
        trap: 'A frase fica com um "buraco" no meio — é o parêntese verbal alemão.',
      },
      {
        languageCode: 'ru',
        note: 'Usa-se "нужно" ou "надо" com quem precisa no dativo: "мне нужно".',
        trap: 'A frase não tem sujeito no nominativo — quem precisa não é o sujeito gramatical.',
      },
    ],
  },
  {
    id: 'combinar-encontro',
    question: 'Como combino de encontrar alguém?',
    goal: 'Marcar hora e lugar com outra pessoa.',
    level: 'A2',
    columns: ['AÇÃO', 'COM QUEM', 'QUANDO', 'ONDE'],
    notes: [
      { languageCode: 'en', note: 'Ordem fixa: o que, depois quando, depois onde.' },
      { languageCode: 'es', note: 'Ordem parecida com a do português, com mais liberdade.' },
      {
        languageCode: 'de',
        note: 'A ordem do meio da frase é tempo, modo e lugar — nessa sequência.',
        trap: 'É o inverso do português, que costuma pôr o lugar antes do tempo.',
      },
      {
        languageCode: 'ru',
        note: '"com quem" pede o caso instrumental: "с другом".',
        trap: 'O instrumental não tem equivalente no alemão — esta célula não tem par.',
      },
    ],
  },
  {
    id: 'falar-de-horario',
    question: 'Como digo e pergunto a que horas algo acontece?',
    goal: 'Dizer a hora e perguntar quando algo abre, fecha ou começa.',
    level: 'A1',
    columns: ['O QUÊ', 'AÇÃO', 'A QUE HORAS'],
    notes: [
      {
        languageCode: 'en',
        note: 'A hora leva "at": "It opens at six." Na pergunta, "What time does it open?", com "does".',
        trap: 'Dizer "open at the six" ou esquecer o "does" na pergunta.',
      },
      {
        languageCode: 'es',
        note: 'A hora leva artigo feminino: "a las seis", "a la una". Pergunta: "¿A qué hora abre?"',
        trap: 'O português diz "às seis" e o espanhol separa: "a las seis", nunca "as seis".',
      },
      { languageCode: 'de', note: 'A hora leva "um": "um sechs Uhr". O verbo continua na segunda posição.' },
      { languageCode: 'ru', note: 'A hora leva "в" e o número muda a forma de "час": в час, в два часа, в пять часов.' },
    ],
  },
  {
    id: 'descrever-algo',
    question: 'Como digo como uma coisa é ou está?',
    goal: 'Descrever o tempo, um lugar ou um objeto com um adjetivo.',
    level: 'A1',
    columns: ['O QUÊ', 'SER/ESTAR', 'COMO'],
    notes: [
      {
        languageCode: 'en',
        note: 'Um verbo só, "to be", e o adjetivo não muda: "It is cold", "The streets are wet". O tempo pede o sujeito "it".',
        trap: 'Dizer "Is cold" sem o "it", como no português.',
      },
      {
        languageCode: 'es',
        note: 'Ser para o que a coisa é, estar para como ela está. O tempo usa "hacer": "Hace frío", "Hace sol".',
        trap: 'Dizer "Está frío" para o tempo: o espanhol diz "Hace frío".',
      },
      { languageCode: 'de', note: 'Depois de "sein" o adjetivo fica sem terminação: "Es ist kalt".' },
      { languageCode: 'ru', note: 'No presente não há verbo "ser": "Сегодня холодно". O adjetivo concorda em gênero.' },
    ],
  },
  {
    id: 'dizer-o-que-quero',
    question: 'Como digo o que eu quero, sem soar grosso?',
    goal: 'Dizer o que quer e quanto quer numa loja ou num balcão.',
    level: 'A1',
    columns: ['QUEM', 'QUERER', 'QUANTO', 'O QUÊ'],
    notes: [
      {
        languageCode: 'en',
        note: '"I\'d like" é a forma educada; "I want" é direto demais com desconhecidos.',
        trap: 'Usar "I want" no balcão: está certo, mas soa como ordem.',
      },
      {
        languageCode: 'es',
        note: 'O imperfeito amacia o pedido: "Quería medio kilo". "Quiero" também é normal na Espanha.',
        trap: 'Dizer "Yo quería": o pronome sobra, o verbo já diz quem é.',
      },
      { languageCode: 'de', note: '"Ich möchte" ou "Ich hätte gern", e a coisa pedida vai no acusativo.' },
      { languageCode: 'ru', note: '"Я хочу" é direto; no balcão o comum é "Мне, пожалуйста..." com a coisa no acusativo.' },
    ],
  },
  {
    id: 'falar-de-planos',
    question: 'Como digo o que vou fazer?',
    goal: 'Falar de planos e intenções para os próximos dias.',
    level: 'A2',
    columns: ['QUEM', 'IR', 'AÇÃO', 'QUANDO'],
    notes: [
      {
        languageCode: 'en',
        note: '"Be going to" mais o verbo: "I\'m going to rest". Plano já marcado usa o presente contínuo: "I\'m meeting her on Saturday".',
        trap: 'Dizer "I go to rest tomorrow", traduzindo "vou descansar" palavra por palavra.',
      },
      {
        languageCode: 'es',
        note: '"Ir a" mais infinitivo: "Voy a descansar". O "a" é obrigatório.',
        trap: 'Dizer "Voy descansar", sem o "a", como no português.',
      },
      { languageCode: 'de', note: 'O presente com a palavra de tempo já diz o futuro: "Morgen fahre ich nach Hause".' },
      { languageCode: 'ru', note: 'Verbo perfectivo no presente vale futuro; com imperfectivo usa-se "буду" mais infinitivo.' },
    ],
  },
  {
    id: 'comparar-duas-coisas',
    question: 'Como comparo duas coisas?',
    goal: 'Dizer o que é maior, melhor ou mais barato, e do que gosta mais.',
    level: 'A2',
    columns: ['A', 'SER', 'MAIS/MENOS', 'COMO', 'QUE B'],
    notes: [
      {
        languageCode: 'en',
        note: 'Adjetivo curto ganha "-er" (cheaper), longo usa "more" (more expensive). A segunda coisa vem com "than".',
        trap: 'Dizer "more cheap" ou "more better", ou trocar "than" por "that".',
      },
      {
        languageCode: 'es',
        note: '"Más" ou "menos" mais o adjetivo, e "que" antes da segunda coisa. Irregulares: mejor, peor, mayor, menor.',
        trap: 'Dizer "más mejor" ou "más bueno": o comparativo de bueno é só "mejor".',
      },
      { languageCode: 'de', note: 'O adjetivo ganha "-er" e a segunda coisa vem com "als": "billiger als".' },
      { languageCode: 'ru', note: 'Forma em "-ее" (дешевле, лучше) e "чем" antes da segunda coisa.' },
    ],
  },
  {
    id: 'dizer-o-que-esta-acontecendo',
    question: 'Como digo o que estou fazendo agora?',
    goal: 'Dizer o que está acontecendo neste momento.',
    level: 'A2',
    columns: ['QUEM', 'ESTAR', 'AÇÃO', 'AGORA'],
    notes: [
      {
        languageCode: 'en',
        note: '"Be" mais o verbo em "-ing": "I\'m arriving". O presente simples é para hábito, não para agora.',
        trap: 'Dizer "I arrive now": para o que acontece agora o inglês exige o "-ing".',
      },
      {
        languageCode: 'es',
        note: '"Estar" mais gerúndio em "-ando" ou "-iendo": "Estoy llegando". Funciona como o português do Brasil.',
        trap: 'O gerúndio de alguns verbos muda a vogal: "durmiendo", "pidiendo", "leyendo".',
      },
      { languageCode: 'de', note: 'Não há tempo próprio: o presente com "gerade" faz esse papel. "Ich komme gerade an".' },
      { languageCode: 'ru', note: 'O presente do verbo imperfectivo com "сейчас": "Я сейчас еду".' },
    ],
  },
  {
    id: 'convidar',
    question: 'Como convido alguém e respondo a um convite?',
    goal: 'Convidar, aceitar e recusar com educação.',
    level: 'A2',
    columns: ['QUERER', 'QUEM', 'AÇÃO', 'COM QUEM'],
    notes: [
      {
        languageCode: 'en',
        note: '"Do you want to...?" entre amigos; "Would you like to...?" é mais educado. Aceitar: "I\'d love to".',
        trap: 'Responder só "Yes, I want": o natural é "Sure" ou "I\'d love to".',
      },
      {
        languageCode: 'es',
        note: '"¿Quieres venir?" ou "¿Te apetece...?" na Espanha. Aceitar: "Vale" ou "Me encantaría".',
        trap: '"Con nosotros", e não "con nós"; e "conmigo", "contigo" são uma palavra só.',
      },
      { languageCode: 'de', note: '"Möchtest du...?" e o verbo principal vai para o fim: "Möchtest du mitkommen?"' },
      { languageCode: 'ru', note: '"Хочешь пойти с нами?" O "com a gente" pede o instrumental: "с нами".' },
    ],
  },
  {
    id: 'pedir-desculpa-e-explicar',
    question: 'Como peço desculpa e explico o motivo?',
    goal: 'Desculpar-se e dar a razão do que aconteceu.',
    level: 'A2',
    columns: ['DESCULPA', 'O QUE HOUVE', 'PORQUE', 'MOTIVO'],
    notes: [
      {
        languageCode: 'en',
        note: '"Sorry" mais a frase direta: "Sorry I\'m late". O motivo vem com "because" e uma frase completa.',
        trap: 'Dizer "Sorry for the late" ou "because of the bus didn\'t come": "because of" só aceita nome.',
      },
      {
        languageCode: 'es',
        note: '"Perdón por" mais infinitivo: "Perdón por llegar tarde". O motivo vem com "porque", junto e sem acento.',
        trap: 'Trocar "porque" (resposta) por "por qué" (pergunta).',
      },
      { languageCode: 'de', note: '"Entschuldigung" e o motivo com "weil", que joga o verbo para o fim da frase.' },
      { languageCode: 'ru', note: '"Извините" e o motivo com "потому что". "Atrasar-se" é um verbo só: "опоздать".' },
    ],
  },
  {
    id: 'dar-opiniao',
    question: 'Como dou a minha opinião e digo se concordo?',
    goal: 'Opinar, concordar e discordar sem soar agressivo.',
    level: 'A2',
    columns: ['ACHO QUE', 'QUEM', 'AÇÃO'],
    notes: [
      {
        languageCode: 'en',
        note: '"I think" mais a frase, e o "that" pode cair. Concordar: "I agree", sem o verbo "to be".',
        trap: 'Dizer "I am agree", traduzindo "estou de acordo".',
      },
      {
        languageCode: 'es',
        note: '"Creo que" pede indicativo; "No creo que" pede subjuntivo. Concordar: "Estoy de acuerdo".',
        trap: 'Dizer "Yo concordo": o natural é "Estoy de acuerdo" ou "Tienes razón".',
      },
      { languageCode: 'de', note: '"Ich glaube, dass..." manda o verbo para o fim; "Ich finde" mais adjetivo é o mais curto.' },
      { languageCode: 'ru', note: '"Я думаю, что..." para opinar; para concordar, "Я согласен" ou "согласна", conforme quem fala.' },
    ],
  },
  {
    id: 'dizer-o-que-sinto',
    question: 'Como digo o que sinto no corpo?',
    goal: 'Dizer onde dói e como se sente, numa farmácia ou num médico.',
    level: 'A2',
    columns: ['A QUEM', 'DOER/SENTIR', 'O QUÊ'],
    notes: [
      {
        languageCode: 'en',
        note: 'Quem sente é o sujeito: "I have a headache", "My head hurts", "I feel sick".',
        trap: 'Dizer "I am with headache", traduzindo "estou com dor de cabeça".',
      },
      {
        languageCode: 'es',
        note: '"Doler" funciona como "gustar": "Me duele la cabeza", "Me duelen los pies". Usa artigo, não possessivo.',
        trap: 'Dizer "Me duele mi cabeza": o espanhol diz "la cabeza".',
      },
      { languageCode: 'de', note: '"Mein Kopf tut weh" ou "Ich habe Kopfschmerzen": a dor vira uma palavra composta.' },
      { languageCode: 'ru', note: '"У меня болит голова": quem sente vai depois de "у", no genitivo.' },
    ],
  },
  {
    id: 'dizer-que-existe',
    question: 'Como digo que há ou não há alguma coisa?',
    goal: 'Dizer o que existe num lugar e avisar de um problema.',
    level: 'A1',
    columns: ['HÁ', 'QUANTO', 'O QUÊ', 'ONDE'],
    notes: [
      {
        languageCode: 'en',
        note: '"There is" para um, "there are" para vários. Negando: "There isn\'t a window", "There aren\'t any towels".',
        trap: 'Dizer "Have a problem", traduzindo o "tem" do português falado.',
      },
      {
        languageCode: 'es',
        note: '"Hay" serve para um e para vários e não muda: "Hay un problema", "Hay dos camas".',
        trap: 'Dizer "Tiene un problema" para "tem um problema": existência é "hay".',
      },
      { languageCode: 'de', note: '"Es gibt" mais acusativo: "Es gibt ein Problem". Negando, "kein": "Es gibt kein Fenster".' },
      { languageCode: 'ru', note: '"Есть" para o que existe; o que não existe vai com "нет" e genitivo: "нет окна".' },
    ],
  },
  {
    id: 'pedir-permissao',
    question: 'Como pergunto se posso fazer alguma coisa?',
    goal: 'Pedir permissão e perguntar se algo é possível.',
    level: 'A2',
    columns: ['PODER', 'QUEM', 'AÇÃO', 'O QUÊ'],
    notes: [
      {
        languageCode: 'en',
        note: '"Can I...?" no dia a dia e "Could I...?" mais educado, com o verbo sem "to".',
        trap: 'Dizer "Can I to change" ou "I can change?" sem inverter.',
      },
      {
        languageCode: 'es',
        note: '"¿Puedo...?" mais infinitivo. Para regra geral, "¿Se puede...?": "¿Se puede pagar con tarjeta?"',
        trap: 'O verbo muda a vogal: "puedo", não "podo".',
      },
      { languageCode: 'de', note: '"Kann ich...?" pergunta se é possível e "Darf ich...?" se é permitido; o infinitivo vai para o fim.' },
      { languageCode: 'ru', note: '"Можно" mais infinitivo, sem sujeito: "Можно поменять билет?"' },
    ],
  },
  {
    id: 'contar-o-que-aconteceu',
    question: 'Como conto uma história na ordem em que aconteceu?',
    goal: 'Narrar vários fatos seguidos, ligando um ao outro.',
    level: 'A2',
    columns: ['ORDEM', 'QUEM', 'AÇÃO NO PASSADO', 'O QUÊ'],
    notes: [
      {
        languageCode: 'en',
        note: 'Passado simples em toda a sequência, ligado por "first", "then", "after that", "in the end".',
        trap: 'Usar "after" sozinho no lugar de "then": "After I looked everywhere" fica sem fim.',
      },
      {
        languageCode: 'es',
        note: 'Indefinido para cada fato: "perdí", "busqué", "encontré". Ligações: "primero", "después", "al final".',
        trap: 'Usar o perfeito composto para tudo: uma sequência terminada pede "perdí", não "he perdido".',
      },
      { languageCode: 'de', note: 'Na fala usa-se o Perfekt; depois de "zuerst" ou "dann" o verbo vem antes do sujeito.' },
      { languageCode: 'ru', note: 'Fatos em sequência pedem verbos perfectivos no passado: "потерял", "нашёл".' },
    ],
  },
  {
    id: 'dizer-o-que-sei-fazer',
    question: 'Como digo o que eu sei ou consigo fazer?',
    goal: 'Falar de habilidades e do que já consegue fazer sozinho.',
    level: 'A2',
    columns: ['QUEM', 'SABER/PODER', 'AÇÃO', 'COMO'],
    notes: [
      {
        languageCode: 'en',
        note: '"Can" serve para saber e para conseguir: "I can swim", "I can travel alone". O verbo vai sem "to".',
        trap: 'Dizer "I know speak": habilidade é "can", ou "know how to".',
      },
      {
        languageCode: 'es',
        note: '"Saber" para habilidade aprendida e "poder" para possibilidade: "Sé nadar", "Puedo ir mañana".',
        trap: 'Dizer "Puedo hablar español" para dizer que sabe: o natural é "Sé hablar" ou só "Hablo".',
      },
      { languageCode: 'de', note: '"Können" para as duas coisas, com o infinitivo no fim: "Ich kann ein bisschen sprechen".' },
      { languageCode: 'ru', note: '"Уметь" para habilidade aprendida e "мочь" para possibilidade.' },
    ],
  },
];

export function findCanDo(id: string): CanDo | undefined {
  return CAN_DOS.find((c) => c.id === id);
}

/** As can-dos que cabem no nivel mais baixo entre os idiomas do aluno. */
export function canDosUpTo(level: CanDoLevel): CanDo[] {
  const order: CanDoLevel[] = ['A1', 'A2', 'B1'];
  const ceiling = order.indexOf(level);
  return CAN_DOS.filter((c) => order.indexOf(c.level) <= ceiling);
}

/**
 * Mesma convencao de `structure:` e `alphabet:`: o progresso das tres trilhas
 * divide a tabela `grammar_progress`, e o prefixo e o que as mantem separadas.
 */
export function canDoTopicId(canDoId: string): string {
  return `cando:${canDoId}`;
}
