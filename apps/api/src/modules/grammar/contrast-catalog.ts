/**
 * Catalogo de contrastes gramaticais.
 *
 * A ideia do modulo: o aluno estuda quatro idiomas ao mesmo tempo, e a confusao
 * quase nunca esta dentro de um idioma isolado -- esta no descompasso entre
 * eles. Quem fala portugues e quer "estar" em ingles nao tem um problema de
 * ingles, tem um problema de mapeamento. Por isso cada topico aqui descreve UM
 * conceito atraves dos cinco idiomas de uma vez -- os quatro de estudo mais o
 * portugues.
 *
 * Por que curado e nao gerado por IA: uma explicacao gramatical errada e pior
 * que nenhuma -- o aluno decora a regra torta e leva anos para desaprender. O
 * mapa (quem se parece com quem, e onde) fica fixo aqui; a IA so gera exemplos
 * e exercicios EM CIMA deste mapa, nunca o mapa em si.
 *
 * A chave de tudo e `groups`: a particao dos idiomas por comportamento. Dela
 * saem sozinhos o idioma que CONFIRMA a intuicao do aluno e o que CONTRASTA
 * com ela -- ver `supportFor`.
 */

export type Lang = 'pt' | 'en' | 'es' | 'de' | 'ru';

/** Os quatro que o aluno estuda. O portugues e a lingua materna, o apoio. */
export const STUDY_LANGUAGES: readonly Lang[] = ['en', 'es', 'de', 'ru'] as const;

/**
 * Os idiomas que o produto ensina hoje.
 *
 * O catalogo continua escrito nos quatro (STUDY_LANGUAGES) -- o conteudo de
 * alemao e russo fica guardado --, mas so estes viram alvo de estudo e so
 * eles aparecem na comparacao, junto com o portugues.
 *
 * Historico: o produto nasceu com os quatro, passou a ingles e alemao em
 * 2026-11 e logo depois a ingles e espanhol.
 */
export const ACTIVE_LANGUAGES: readonly Lang[] = ['en', 'es'] as const;

export const LANG_NAME: Record<Lang, string> = {
  pt: 'português',
  en: 'inglês',
  es: 'espanhol',
  de: 'alemão',
  ru: 'russo',
};

/** Uma mesma frase escrita nos cinco idiomas, para comparacao lado a lado. */
export interface ContrastExample {
  /** O que a frase quer dizer, em portugues corrido. */
  gloss: string;
  pt: string;
  en: string;
  es: string;
  de: string;
  ru: string;
  /** Onde esta a diferenca, em uma linha. */
  note?: string;
}

/** O erro classico de interferencia entre os idiomas neste topico. */
export interface ContrastTrap {
  wrong: string;
  right: string;
  why: string;
}

export interface ContrastTopic {
  id: string;
  title: string;
  /** A duvida do aluno, escrita como ele a formularia. */
  question: string;
  /** Idiomas para os quais este topico faz sentido como ALVO de estudo. */
  targets: Lang[];
  /**
   * Particao dos idiomas por comportamento: idiomas no mesmo grupo resolvem o
   * conceito de forma parecida. E so isto que decide quem ajuda e quem
   * contrasta -- nada mais no catalogo precisa saber dessa escolha.
   */
  groups: Lang[][];
  /** Como cada idioma resolve o conceito, em uma frase. */
  behavior: Record<Lang, string>;
  examples: ContrastExample[];
  trap?: ContrastTrap;
  /**
   * Analogia parcial, para quando o alvo esta sozinho no seu grupo e nenhum
   * outro idioma confirma a intuicao. E o que evita que o topico pareca
   * arbitrario ("alemao e assim porque sim").
   */
  bridge?: string;
  level: 'A1' | 'A2' | 'B1' | 'B2';
}

export const CONTRAST_TOPICS: ContrastTopic[] = [
  {
    id: 'ser-estar',
    title: 'Ser e estar viram um verbo só',
    question: 'Se "ser" e "estar" são coisas diferentes, por que em inglês os dois são "to be"?',
    targets: ['en', 'de', 'ru'],
    groups: [['pt', 'es'], ['en', 'de'], ['ru']],
    behavior: {
      pt: 'Dois verbos: "ser" para o que define, "estar" para o que é estado ou situação.',
      es: 'Igual ao português: ser/estar, com a mesma lógica. Sua intuição funciona quase inteira aqui.',
      en: 'Um verbo só, "to be". A diferença some do verbo e reaparece em outro lugar: no adjetivo, no tempo verbal ou no contexto.',
      de: 'Um verbo só, "sein". Como no inglês, o estado passageiro aparece por outros meios, não pelo verbo.',
      ru: 'Nenhum verbo. No presente a cópula simplesmente não existe: "Он скучный" é literalmente "ele chato".',
    },
    examples: [
      {
        gloss: 'característica permanente',
        pt: 'Ele é chato.',
        en: 'He is boring.',
        es: 'Él es aburrido.',
        de: 'Er ist langweilig.',
        ru: 'Он скучный.',
      },
      {
        gloss: 'estado passageiro — mesmo adjetivo, sentido oposto',
        pt: 'Ele está entediado.',
        en: 'He is bored.',
        es: 'Él está aburrido.',
        de: 'Er langweilt sich.',
        ru: 'Ему скучно.',
        note: 'Em português e espanhol muda só o verbo (é/está, es/está). Em inglês o verbo fica igual e quem muda é o adjetivo (boring/bored).',
      },
    ],
    trap: {
      wrong: 'I am boring. (querendo dizer "estou entediado")',
      right: 'I am bored.',
      why: 'O inglês não distingue no verbo, então distingue no adjetivo: -ing é o que a coisa causa, -ed é o que você sente. Dizer "I am boring" é se declarar uma pessoa chata.',
    },
    bridge:
      'Português e espanhol usam dois verbos, o inglês usa um só. Mas a distinção não sumiu: o trabalho que o português faz no verbo (é/está), o inglês faz no adjetivo (boring/bored). Por isso a pergunta útil em inglês não é "qual é o verbo", é "para onde foi a distinção". Quase sempre ela foi parar na terminação do adjetivo: -ing é o que a coisa causa, -ed é o que você sente.',
    level: 'A1',
  },
  {
    id: 'separable-verbs',
    title: 'Verbos que se partem ao meio',
    question: 'Por que o inglês usa "get up", "give up", "turn on" em vez de um verbo só?',
    targets: ['de', 'en'],
    groups: [
      ['de', 'en'],
      ['pt', 'es', 'ru'],
    ],
    behavior: {
      de: 'Verbos separáveis: "aufstehen" vira "ich stehe früh auf". O prefixo desgruda e vai para o fim.',
      en: 'Phrasal verbs: "stand up", "give up", "turn on". A partícula também se solta: "turn it on".',
      pt: 'Não existe. O verbo é uma peça só; o sentido extra vem de outro verbo ou de uma locução.',
      es: 'Não existe, igual ao português.',
      ru: 'Tem prefixos que mudam o sentido do verbo (вставать, приходить, уходить), mas eles ficam colados: nunca se soltam para o fim da frase.',
    },
    examples: [
      {
        gloss: 'levantar-se cedo',
        pt: 'Eu me levanto cedo.',
        en: 'I get up early.',
        es: 'Me levanto temprano.',
        de: 'Ich stehe früh auf.',
        ru: 'Я встаю рано.',
        note: 'O inglês usa duas peças (get + up). Português e espanhol resolvem com um verbo reflexivo, numa peça só (me levanto).',
      },
      {
        gloss: 'desistir',
        pt: 'Não desista.',
        en: "Don't give up.",
        es: 'No te rindas.',
        de: 'Gib nicht auf.',
        ru: 'Не сдавайся.',
      },
    ],
    bridge:
      'O português também tem verbos com partícula, só que menos: "jogar fora", "pôr para fora", "dar em cima", "botar pra frente". Em todos eles o sentido não está no verbo nem na partícula sozinhos, está na dupla — exatamente como "give up" ou "turn on". O inglês só fez disso o jeito normal de criar verbo. Aprenda cada phrasal verb como uma palavra nova, e lembre que, com pronome, a partícula vai para o fim: "turn it on", nunca "turn on it".',
    level: 'A2',
  },
  {
    id: 'cases',
    title: 'Os quatro casos do alemão',
    question: 'Por que "der" às vezes vira "den", "dem" ou "des"?',
    targets: ['de', 'ru'],
    groups: [
      ['de', 'ru'],
      ['pt', 'es', 'en'],
    ],
    behavior: {
      de: 'Quatro casos (nominativo, acusativo, dativo, genitivo). O artigo muda de forma conforme a função do substantivo na frase.',
      ru: 'Seis casos, e a marca não vai no artigo (que não existe): vai na terminação do próprio substantivo, do adjetivo e do pronome.',
      pt: 'O substantivo nunca muda de forma. A função vem da posição e das preposições.',
      es: 'Igual ao português.',
      en: 'Igual ao português: a posição na frase é que manda.',
    },
    examples: [
      {
        gloss: 'o cachorro como sujeito',
        pt: 'O cachorro vê o homem.',
        en: 'The dog sees the man.',
        es: 'El perro ve al hombre.',
        de: 'Der Hund sieht den Mann.',
        ru: 'Собака видит человека.',
      },
      {
        gloss: 'o cachorro como objeto',
        pt: 'O homem vê o cachorro.',
        en: 'The man sees the dog.',
        es: 'El hombre ve al perro.',
        de: 'Der Mann sieht den Hund.',
        ru: 'Человек видит собаку.',
        note: 'O alemão marca quem é visto (der Hund virou den Hund). Em português e inglês a palavra é idêntica — só mudou de lugar.',
      },
    ],
    bridge:
      'Você já usa casos todos os dias, só que apenas nos pronomes: "eu" vira "me" e "mim" conforme a função ("eu vi", "me viu", "para mim"). Em inglês é o mesmo: I / me, he / him. O alemão não inventou nada — estendeu a TODOS os substantivos, pelo artigo, aquilo que o português e o inglês fazem com meia dúzia de pronomes. Quando travar no "den", lembre de "he" virando "him": é a mesma troca, só que agora vale para o cachorro e para o homem também.',
    trap: {
      wrong: 'Ich sehe der Mann.',
      right: 'Ich sehe den Mann.',
      why: 'Quem é visto é objeto direto, então vai para o acusativo. É a mesma lógica de dizer "ele me viu" e não "ele eu viu".',
    },
    level: 'A1',
  },
  {
    id: 'subject-drop',
    title: 'Quando o sujeito pode sumir',
    question: 'Por que preciso repetir "I", "you", "he" toda hora se em português eu simplesmente omito?',
    targets: ['en', 'de'],
    groups: [
      ['pt', 'es', 'ru'],
      ['en', 'de'],
    ],
    behavior: {
      pt: 'O sujeito pode sumir: a terminação do verbo já diz quem fala. "Falo português."',
      es: 'Igual ao português, e ainda mais frequente. "Hablo español."',
      ru: 'O pronome pode cair, porque o verbo conjuga por pessoa — e o russo vai além: em frases impessoais não há sujeito nenhum, nem postiço.',
      en: 'O sujeito é obrigatório. O verbo quase não muda de forma, então sem o pronome ninguém sabe quem é.',
      de: 'O sujeito é obrigatório, mesmo com o verbo bem conjugado.',
    },
    examples: [
      {
        gloss: 'eu falo três idiomas',
        pt: 'Falo três idiomas.',
        en: 'I speak three languages.',
        es: 'Hablo tres idiomas.',
        de: 'Ich spreche drei Sprachen.',
        ru: 'Говорю на трёх языках.',
        note: 'Português e espanhol dispensam o pronome, porque o verbo já diz quem fala. O inglês não.',
      },
      {
        gloss: 'está chovendo',
        pt: 'Está chovendo.',
        en: 'It is raining.',
        es: 'Está lloviendo.',
        de: 'Es regnet.',
        ru: 'Идёт дождь.',
        note: 'Aqui nem existe sujeito de verdade, mas o inglês inventa um ("it") só para preencher a vaga. Português e espanhol nem isso: "está chovendo" e "está lloviendo" não têm sujeito nenhum.',
      },
    ],
    bridge:
      'O motivo é a terminação do verbo. Em português e espanhol, "falo", "falas", "fala" já dizem quem fala, e o pronome vira repetição. Em inglês, "speak" é igual para eu, você, nós e eles — sem o pronome ninguém sabe quem é. Repare no seu próprio português falado: "você fala", "ele fala", "a gente fala" soam iguais, e por isso o brasileiro já repete o pronome muito mais que o espanhol. O inglês só levou isso até o fim.',
    trap: {
      wrong: 'Is raining today.',
      right: 'It is raining today.',
      why: 'A frase em inglês precisa de um sujeito mesmo quando não há ninguém agindo. O "it" não significa nada — ele só ocupa o lugar.',
    },
    level: 'A1',
  },
  {
    id: 'gender',
    title: 'O gênero das palavras não combina entre os idiomas',
    question: 'Se "ponte" é feminina em português, por que "el puente" é masculino?',
    targets: ['de', 'es', 'ru'],
    // Agrupado por TER ou nao ter genero, e nao por quantos generos: o que o
    // aluno precisa confirmar e a categoria ("substantivo carrega genero"), e
    // e nisso que portugues, espanhol e alemao concordam. Que o alemao tenha
    // um terceiro genero e que os generos nao batam entre si e justamente a
    // licao -- ela vive nos exemplos, nao na particao.
    groups: [['pt', 'es', 'de', 'ru'], ['en']],
    behavior: {
      pt: 'Dois gêneros: masculino e feminino. Todo substantivo tem um.',
      es: 'Dois gêneros também — mas nem sempre os mesmos do português.',
      ru: 'Três gêneros, como o alemão, mas com uma vantagem enorme: a terminação quase sempre entrega qual é (consoante = masculino, -а/-я = feminino, -о/-е = neutro).',
      de: 'Três gêneros: der (masculino), die (feminino), das (neutro). E o neutro pega coisas que você juraria ter gênero.',
      en: 'Nenhum. "The" serve para tudo, e essa é uma das poucas coisas que o inglês simplificou.',
    },
    examples: [
      {
        gloss: 'a ponte',
        pt: 'a ponte',
        en: 'the bridge',
        es: 'el puente',
        de: 'die Brücke',
        ru: 'мост',
        note: 'Feminina em português, masculina em espanhol. As duas línguas têm os mesmos dois gêneros, mas não distribuem as palavras do mesmo jeito: é preciso aprender cada uma já com o artigo.',
      },
      {
        gloss: 'a menina',
        pt: 'a menina',
        en: 'the girl',
        es: 'la niña',
        de: 'das Mädchen',
        ru: 'девочка',
        note: 'Aqui português e espanhol concordam (a menina, la niña) — e é isso que faz você baixar a guarda nas palavras em que eles discordam. O inglês não tem gênero e usa "the" para tudo.',
      },
    ],
    trap: {
      wrong: 'la puente / la leche es bueno',
      right: 'el puente / la leche es buena',
      why: 'O espanhol parece português o suficiente para você baixar a guarda — e é exatamente aí que o gênero troca: el puente, el árbol, el color, la leche, la sal, la nariz. Aprenda todo substantivo já com o artigo colado.',
    },
    level: 'A1',
  },
  {
    id: 'present-perfect',
    title: 'O passado que ainda toca o presente',
    question: 'Quando uso "I did" e quando uso "I have done"?',
    targets: ['en', 'de', 'es', 'ru'],
    groups: [['en'], ['es'], ['de'], ['pt'], ['ru']],
    behavior: {
      en: 'Present perfect ("I have eaten") para o que ainda respinga no agora; simple past ("I ate") para o que está fechado. Marcador de tempo encerrado exige simple past.',
      es: 'Pretérito perfecto ("he comido") para hoje, esta semana, este ano; indefinido ("comí") para períodos encerrados. A régua é o período, não a consequência.',
      de: 'Perfekt ("ich habe gegessen") é o passado FALADO padrão, sem nuance nenhuma. O Präteritum fica para a escrita.',
      pt: 'Cuidado: "tenho comido" NÃO é o present perfect. Em português isso virou hábito repetido, sentido que nenhum dos outros tem.',
      ru: 'Não existe tempo composto nenhum: um único passado, e a nuance de "concluído" vem do ASPECTO do verbo (поел = comi e acabou; ел = estava comendo).',
    },
    examples: [
      {
        gloss: 'eu comi — agora há pouco, ainda estou satisfeito',
        pt: 'Eu comi.',
        en: 'I have eaten.',
        es: 'He comido.',
        de: 'Ich habe gegessen.',
        ru: 'Я поел.',
      },
      {
        gloss: 'eu comi ontem — período fechado',
        pt: 'Eu comi ontem.',
        en: 'I ate yesterday.',
        es: 'Comí ayer.',
        de: 'Ich habe gestern gegessen.',
        ru: 'Вчера я поел.',
        note: 'O inglês é obrigado a trocar para o simple past por causa do "yesterday". O espanhol também troca (he comido → comí), mas pelo motivo dele: ontem é um período já encerrado.',
      },
    ],
    bridge:
      'Este é o tópico em que cada idioma se comporta de um jeito diferente — por isso ele confunde tanto. Mas a FORMA é a mesma nos três: verbo auxiliar + particípio (tenho comido / have eaten / he comido). Você não precisa aprender a construir nada novo; precisa aprender só QUANDO cada língua a usa. Em inglês a régua é a consequência no presente, em espanhol é o período de tempo (hoje, esta semana, este ano), e em português a forma foi sequestrada para significar hábito repetido.',
    trap: {
      wrong: 'I have eaten yesterday.',
      right: 'I ate yesterday.',
      why: 'Quem estuda espanhol aprende "he comido" para o passado recente e tende a levar a forma composta para o inglês. Mas o inglês proíbe present perfect junto de um marcador de tempo encerrado: yesterday, last week, in 2020 pedem simple past.',
    },
    level: 'A2',
  },
  {
    id: 'word-order',
    title: 'Onde o verbo tem que ficar',
    question: 'Por que em inglês não posso mudar a ordem da frase como em português?',
    targets: ['de', 'en'],
    groups: [['de'], ['en'], ['pt', 'es', 'ru']],
    behavior: {
      de: 'O verbo conjugado é sempre o SEGUNDO elemento da frase principal. Em oração subordinada ele vai para o fim.',
      en: 'Ordem rígida sujeito-verbo-objeto. Mudar a ordem muda o sentido ou quebra a frase.',
      pt: 'Ordem flexível: dá para mover elementos por ênfase sem quebrar nada.',
      es: 'Flexível como o português.',
      ru: 'A mais livre das cinco, e por um motivo: o caso já diz quem faz o quê, então a ordem sobra para marcar o que é novidade na frase.',
    },
    examples: [
      {
        gloss: 'hoje eu vou ao cinema',
        pt: 'Hoje eu vou ao cinema.',
        en: 'Today I go to the cinema.',
        es: 'Hoy voy al cine.',
        de: 'Heute gehe ich ins Kino.',
        ru: 'Сегодня я иду в кино.',
        note: 'Começar por "hoje" não mexe em nada nos três. Mas português e espanhol ainda podem tirar o sujeito ("hoy voy"); o inglês tem de manter o "I" antes do verbo.',
      },
      {
        gloss: 'eu sei que ele vem hoje',
        pt: 'Eu sei que ele vem hoje.',
        en: 'I know that he comes today.',
        es: 'Sé que él viene hoy.',
        de: 'Ich weiß, dass er heute kommt.',
        ru: 'Я знаю, что он сегодня придёт.',
        note: 'Em português e espanhol dá para dizer "vem ele hoje" ou "viene él hoy". Em inglês, "comes he today" é impossível: sujeito antes do verbo, sempre.',
      },
    ],
    bridge:
      'Português e espanhol podem embaralhar a frase porque o verbo carrega a pessoa: "chegou o João" e "llegó Juan" continuam claros. O inglês quase não conjuga, então a ORDEM é o único sinal de quem faz o quê: "the dog bit the man" e "the man bit the dog" são notícias diferentes. Por isso a regra é rígida: sujeito, verbo, objeto. A inversão só aparece em pergunta ("Do you know?") e em frases enfáticas raras ("Never have I seen that").',
    trap: {
      wrong: 'Arrived the guests. / Is very good this book.',
      right: 'The guests arrived. / This book is very good.',
      why: 'Em português "chegaram os convidados" e "é muito bom esse livro" soam normais, e o espanhol faz igual. Em inglês o sujeito tem de vir antes do verbo — jogá-lo para o fim deixa a frase sem sujeito.',
    },
    level: 'A2',
  },
  {
    id: 'negation',
    title: 'Negar duas vezes',
    question: 'Por que "I don\'t know nothing" está errado, se em português a dupla negação é o certo?',
    targets: ['en', 'de'],
    groups: [
      ['pt', 'es', 'ru'],
      ['en', 'de'],
    ],
    behavior: {
      pt: 'A dupla negação é obrigatória: "não vi nada". Uma negação sozinha soa incompleta.',
      es: 'Igual: "no vi nada".',
      ru: 'Obrigatória e ainda mais insistente: todas as palavras negativas se acumulam. "Я никогда ничего никому не говорил" tem quatro negações numa frase só.',
      en: 'Uma negação só. Duas se anulam e viram afirmação — ou soam como fala não padrão.',
      de: 'Uma negação só, e ainda escolhendo entre "nicht" (nega verbo ou frase) e "kein" (nega substantivo).',
    },
    examples: [
      {
        gloss: 'eu não vi nada',
        pt: 'Não vi nada.',
        en: "I didn't see anything.",
        es: 'No vi nada.',
        de: 'Ich habe nichts gesehen.',
        ru: 'Я ничего не видел.',
        note: 'Português e espanhol negam duas vezes (não + nada, no + nada). O inglês troca "nothing" por "anything" para negar uma vez só — ou diz "I saw nothing", sem o "didn\'t".',
      },
      {
        gloss: 'eu não tenho carro',
        pt: 'Não tenho carro.',
        en: "I don't have a car.",
        es: 'No tengo coche.',
        de: 'Ich habe kein Auto.',
        ru: 'У меня нет машины.',
        note: 'Português e espanhol só põem "não/no" antes do verbo. O inglês precisa de um auxiliar para negar: "don\'t have", nunca "I not have".',
      },
    ],
    bridge:
      'Em inglês cada frase aceita UMA negação. Pense nela como uma ficha só: se ela já foi gasta no verbo (didn\'t, don\'t), o resto vira any- (anything, anyone, anywhere); se você preferir gastar a ficha na palavra (nothing, nobody, never), o verbo fica afirmativo. "I didn\'t see anything" e "I saw nothing" dizem o mesmo. O que não existe é gastar duas fichas, como o português e o espanhol fazem sem pensar.',
    trap: {
      wrong: "I don't know nothing.",
      right: "I don't know anything.",
      why: 'A tradução literal do português produz exatamente esta frase, e em inglês padrão ela significa o contrário: que você sabe alguma coisa.',
    },
    level: 'A2',
  },
  {
    id: 'have-age',
    title: 'Ter ou ser uma idade',
    question: 'Por que em inglês eu "sou" 30 anos em vez de "ter" 30 anos?',
    targets: ['en', 'de'],
    // O alemao fica do lado do INGLES aqui: "ich bin 30 Jahre alt" usa sein,
    // nao haben. O russo fica sozinho: nao usa nem ter nem ser, poe a pessoa
    // no dativo. Com ingles e espanhol no estudo, o ingles fica sem aliado e o
    // espanhol ("tengo 30 anos") e o contraste.
    groups: [['pt', 'es'], ['en', 'de'], ['ru']],
    behavior: {
      pt: 'A idade se TEM: "tenho 30 anos".',
      es: 'Igual: "tengo 30 años".',
      ru: 'Nem ter nem ser: a pessoa vai para o dativo e a frase fica impessoal — "мне тридцать лет", algo como "a mim há trinta anos".',
      de: 'A idade se É, mas com "velho" junto: "ich bin 30 Jahre alt", literalmente "eu sou 30 anos velho".',
      en: 'A idade se É: "I am 30". Ter idade não existe como construção.',
    },
    examples: [
      {
        gloss: 'eu tenho trinta anos',
        pt: 'Tenho trinta anos.',
        en: 'I am thirty (years old).',
        es: 'Tengo treinta años.',
        de: 'Ich bin dreißig Jahre alt.',
        ru: 'Мне тридцать лет.',
      },
      {
        gloss: 'estou com fome',
        pt: 'Estou com fome.',
        en: 'I am hungry.',
        es: 'Tengo hambre.',
        de: 'Ich habe Hunger.',
        ru: 'Я голоден.',
        note: 'O espanhol vai ainda mais longe que o português no "ter": TEM fome (tengo hambre), tem frio, tem sono, tem medo. O inglês continua com o "ser": I am hungry, cold, sleepy, afraid.',
      },
    ],
    bridge:
      'O inglês trata idade, fome, frio, sono e medo como CARACTERÍSTICAS de quem fala, não como coisas que a pessoa possui. Por isso tudo isso vem com "to be" + adjetivo: I am thirty, I am hungry, I am cold, I am afraid. Quando a frase em português ou espanhol começar com "tenho/tengo" + um estado, troque por "I am" + o adjetivo correspondente.',
    trap: {
      wrong: 'I have thirty years.',
      right: 'I am thirty.',
      why: 'Vem direto de "tenho trinta anos" e de "tengo treinta años" — as duas línguas que você tem na cabeça empurram para o mesmo erro. Em inglês a frase soa como se você possuísse trinta anos de alguma coisa.',
    },
    level: 'A1',
  },
  {
    id: 'articles-usage',
    title: 'Quando o artigo aparece e quando some',
    question: 'Por que "a vida é bela" vira "life is beautiful", sem artigo?',
    targets: ['en', 'de', 'es'],
    groups: [['pt', 'es', 'de'], ['en'], ['ru']],
    behavior: {
      pt: 'Usa artigo para falar de algo em geral: "a vida", "os brasileiros", "o amor".',
      es: 'Igual ao português: "la vida es bella".',
      de: 'Também usa: "das Leben ist schön".',
      en: 'Sem artigo para conceitos gerais e substantivos incontáveis: "life is beautiful".',
      ru: 'Não existe artigo nenhum, em nenhum caso. O que o artigo faria — separar o já conhecido do novo — o russo faz pela ordem das palavras.',
    },
    examples: [
      {
        gloss: 'a vida é bela',
        pt: 'A vida é bela.',
        en: 'Life is beautiful.',
        es: 'La vida es bella.',
        de: 'Das Leben ist schön.',
        ru: 'Жизнь прекрасна.',
        note: 'O inglês é o único que solta o artigo aqui por REGRA: português e espanhol mantêm "a vida" / "la vida".',
      },
      {
        gloss: 'eu gosto de música',
        pt: 'Eu gosto de música.',
        en: 'I like music.',
        es: 'Me gusta la música.',
        de: 'Ich mag Musik.',
        ru: 'Я люблю музыку.',
      },
    ],
    bridge:
      'Você já sente essa diferença em português, só que resolvida de outro jeito: "gosto de música" (música em geral, sem artigo) contra "gosto da música que você tocou" (uma música específica, com artigo). A distinção genérico x específico já está na sua cabeça — o inglês apenas a levou a sério em toda parte, enquanto o português só a marca depois de certas preposições.',
    trap: {
      wrong: 'The life is beautiful.',
      right: 'Life is beautiful.',
      why: 'Português e espanhol pedem o artigo, então duas das línguas na sua cabeça votam pelo erro. Em inglês, "the life" só cabe quando é uma vida específica: "the life of a doctor".',
    },
    level: 'A2',
  },
  {
    id: 'false-friends',
    title: 'Palavras que parecem iguais e não são',
    question: 'O espanhol é tão parecido com o português que dá para chutar. Onde isso me trai?',
    targets: ['es'],
    groups: [['pt'], ['es'], ['en'], ['de'], ['ru']],
    behavior: {
      pt: 'Base do falso amigo: a palavra existe e é comum.',
      es: 'A mesma forma existe, mas o sentido escorregou — às vezes para um lugar constrangedor.',
      en: 'Ajuda pouco aqui, mas às vezes revela a origem comum da palavra.',
      de: 'Distante demais para gerar este tipo de erro.',
      ru: 'Distante na forma, mas cria armadilha própria pelos empréstimos internacionais: "магазин" é loja, não revista.',
    },
    examples: [
      {
        gloss: 'grávida / comprido',
        pt: 'Ela está grávida. / A rua é comprida.',
        en: 'She is pregnant. / The street is long.',
        es: 'Ella está embarazada. / La calle es larga.',
        de: 'Sie ist schwanger. / Die Straße ist lang.',
        ru: 'Она беременна. / Улица длинная.',
        note: '"Embarazada" é grávida, não envergonhada. E "largo" é comprido, não largo.',
      },
      {
        gloss: 'escritório / oficina',
        pt: 'o escritório / a oficina mecânica',
        en: 'the office / the workshop',
        es: 'la oficina / el taller',
        de: 'das Büro / die Werkstatt',
        ru: 'офис / мастерская',
        note: '"Oficina" em espanhol é escritório. A oficina mecânica é "taller".',
      },
    ],
    bridge:
      'Use o inglês como desempate. Quando português e espanhol divergem, o inglês costuma ficar do lado do espanhol, porque as duas línguas pegaram a palavra pelo mesmo caminho latino: "oficina" (es) = "office" (en), "largo" (es) = "long" (en), "sensible" (es) = "sensitive" (en). Na dúvida sobre uma palavra espanhola que parece portuguesa, pergunte o que o inglês faz com ela — a resposta acerta com frequência surpreendente.',
    trap: {
      wrong: 'Estoy embarazada. (querendo dizer "estou envergonhada")',
      right: 'Estoy avergonzada.',
      why: 'É o falso amigo mais caro do espanhol para brasileiros. A semelhança com "embaraçada" leva direto ao erro.',
    },
    level: 'A2',
  },
  {
    id: 'subjunctive',
    title: 'O subjuntivo que só metade das línguas tem',
    question: 'Como digo "se eu fosse" ou "espero que ele venha" em inglês e espanhol?',
    targets: ['en', 'de', 'es'],
    // Ingles e alemao ficam juntos: os dois perderam o subjuntivo produtivo e
    // resolvem hipotese com auxiliar (would/wurde) mais uma forma fossil
    // (were/ware). Separa-los por causa do Konjunktiv II seria uma distincao
    // de gramatico, nao de aluno -- para quem estuda, a estrategia e a mesma.
    // O russo fica sozinho porque nem forma verbal ele tem: e uma particula.
    groups: [['pt', 'es'], ['en', 'de'], ['ru']],
    behavior: {
      pt: 'Subjuntivo vivo e obrigatório, com três tempos: que eu fale, se eu falasse, quando eu falar.',
      es: 'Igual ao português, quase forma por forma. É o seu maior atalho no espanhol.',
      ru: 'Não há subjuntivo: a partícula "бы" junto do passado cobre toda hipótese, em qualquer pessoa e qualquer tempo. É o sistema mais simples dos cinco.',
      de: 'Konjunktiv II, usado para hipóteses e pedidos educados — em geral com "würde".',
      en: 'Praticamente extinto. Sobrou "if I were" e pouco mais; o resto vira infinitivo ou modal.',
    },
    examples: [
      {
        gloss: 'espero que ele venha',
        pt: 'Espero que ele venha.',
        en: 'I hope he comes.',
        es: 'Espero que venga.',
        de: 'Ich hoffe, dass er kommt.',
        ru: 'Надеюсь, что он придёт.',
        note: 'Português e espanhol mudam a forma do verbo (venha, venga). O inglês usa o presente normal.',
      },
      {
        gloss: 'se eu fosse rico',
        pt: 'Se eu fosse rico...',
        en: 'If I were rich...',
        es: 'Si fuera rico...',
        de: 'Wenn ich reich wäre...',
        ru: 'Если бы я был богат...',
        note: 'Aqui os três marcam a hipótese: fosse, fuera, were. É o último reduto do subjuntivo inglês — "were" para todas as pessoas, inclusive "I".',
      },
    ],
    bridge:
      'O inglês perdeu quase todo o subjuntivo e pôs dois substitutos no lugar: o "would" (o "-ria" do futuro do pretérito: "eu iria" = "I would go") e o infinitivo ("quero que você venha" = "I want you to come"). Sobrou uma forma fóssil, "if I were", que é o par exato de "se eu fosse" e "si yo fuera". No espanhol, ao contrário, o subjuntivo está tão vivo quanto no português: aí a sua intuição funciona forma por forma.',
    trap: {
      wrong: 'I hope that he come.',
      right: 'I hope he comes.',
      why: 'A tentação é traduzir o subjuntivo português por uma forma "especial" em inglês. Não existe: o verbo fica no presente comum, com o -s da terceira pessoa.',
    },
    level: 'B1',
  },
  {
    id: 'adjective-position',
    title: 'Antes ou depois do substantivo',
    question: 'Digo "casa branca" ou "branca casa"?',
    targets: ['en', 'de', 'ru'],
    groups: [
      ['en', 'de', 'ru'],
      ['pt', 'es'],
    ],
    behavior: {
      en: 'O adjetivo vem SEMPRE antes do substantivo. Sem exceção prática.',
      de: 'Também antes — e ainda declina conforme gênero, número e caso.',
      ru: 'Antes também, e declinando por gênero, número e caso — exatamente como o alemão.',
      pt: 'Normalmente depois. Antes é possível e muda a nuance ("um grande homem" x "um homem grande").',
      es: 'Como o português.',
    },
    examples: [
      {
        gloss: 'a casa branca',
        pt: 'a casa branca',
        en: 'the white house',
        es: 'la casa blanca',
        de: 'das weiße Haus',
        ru: 'белый дом',
      },
      {
        gloss: 'um carro vermelho velho',
        pt: 'um carro vermelho velho',
        en: 'an old red car',
        es: 'un coche rojo viejo',
        de: 'ein altes rotes Auto',
        ru: 'старая красная машина',
        note: 'Português e espanhol põem tudo depois. O inglês empilha tudo antes, e ainda cobra uma ordem fixa (idade antes de cor).',
      },
    ],
    bridge:
      'O português também põe adjetivo antes, só que com efeito especial: "um grande homem" não é "um homem grande", "uma velha amiga" não é "uma amiga velha". Em inglês não existe essa escolha: o adjetivo vai sempre antes, e a diferença de sentido vem de outra palavra (a great man x a big man). Pense na "Casa Branca" lida de trás para frente: White House.',
    trap: {
      wrong: 'the house white',
      right: 'the white house',
      why: 'Ordem direta do português e do espanhol. Em inglês o adjetivo nunca fica atrás do substantivo que ele qualifica.',
    },
    level: 'A1',
  },
  {
    id: 'plural',
    title: 'Como se forma o plural',
    question: 'O plural é só pôr um -s, ou tem pegadinha?',
    targets: ['de', 'en', 'es', 'ru'],
    groups: [['de'], ['en'], ['pt', 'es'], ['ru']],
    behavior: {
      pt: 'Regular: -s, com ajustes previsíveis (-ão, -l, -m).',
      es: 'Regular: -s depois de vogal, -es depois de consoante.',
      ru: 'A terminação depende do gênero e da última consoante (-ы, -и, -а, -я), e ainda muda de novo conforme o caso da frase. Previsível, mas nunca é só acrescentar uma letra.',
      en: 'Regular: -s ou -es, com um punhado de irregulares antigos (man/men, child/children).',
      de: 'Cinco terminações possíveis (-e, -en, -er, -s, nada) e ainda pode mudar a vogal do meio (Umlaut). Não há como prever.',
    },
    examples: [
      {
        gloss: 'os livros',
        pt: 'os livros',
        en: 'the books',
        es: 'los libros',
        de: 'die Bücher',
        ru: 'книги',
        note: 'Os três acrescentam -s. O espanhol põe -es depois de consoante (el árbol → los árboles, la ciudad → las ciudades).',
      },
      {
        gloss: 'as mulheres',
        pt: 'as mulheres',
        en: 'the women',
        es: 'las mujeres',
        de: 'die Frauen',
        ru: 'женщины',
        note: 'O inglês também tem irregulares antigos: woman/women, com a mesma lógica de mudar a vogal.',
      },
    ],
    bridge:
      'O plural é o lugar onde as três línguas mais concordam: -s no fim, quase sempre. As pegadinhas são poucas e previsíveis. No espanhol, consoante pede -es (mujer → mujeres) e o -z vira -ces (luz → luces). No inglês, um punhado de palavras antigas muda a vogal em vez de ganhar -s (man/men, woman/women, foot/feet, child/children) — são poucas, e aparecem tanto que vale decorar a lista de uma vez.',
    level: 'A1',
  },
  {
    id: 'prepositions-place',
    title: 'In, on, at — e o caso que vem junto',
    question: 'Como escolho a preposição de lugar, se em português é quase sempre "em"?',
    targets: ['en', 'de', 'ru'],
    groups: [['pt', 'es'], ['en'], ['de', 'ru']],
    behavior: {
      pt: '"Em" cobre quase tudo: na casa, na mesa, na estação.',
      es: '"En" cobre quase tudo, igual ao português.',
      en: 'Três preposições disputam o mesmo espaço: in (dentro), on (sobre uma superfície), at (num ponto).',
      de: 'Além de escolher a preposição, você escolhe o CASO: acusativo se há movimento para lá, dativo se é posição parada.',
      ru: 'Mesma mecânica do alemão: a preposição pede um caso, e o caso muda com o movimento — "на кухне" (preposicional, parado) contra "на кухню" (acusativo, indo).',
    },
    examples: [
      {
        gloss: 'estou na cozinha — parado',
        pt: 'Estou na cozinha.',
        en: 'I am in the kitchen.',
        es: 'Estoy en la cocina.',
        de: 'Ich bin in der Küche.',
        ru: 'Я на кухне.',
        note: 'Português "em", espanhol "en", inglês "in": aqui os três concordam, porque é dentro de um cômodo.',
      },
      {
        gloss: 'vou para a cozinha — movimento',
        pt: 'Vou para a cozinha.',
        en: 'I go into the kitchen.',
        es: 'Voy a la cocina.',
        de: 'Ich gehe in die Küche.',
        ru: 'Я иду на кухню.',
        note: 'Com movimento, o português troca para "para" e o espanhol para "a". O inglês troca "in" por "into" — ou por "to" quando o destino é um lugar e não o interior dele (I go to work).',
      },
    ],
    bridge:
      'Onde o português e o espanhol usam "em/en" para quase tudo, o inglês pergunta a forma do lugar. Dentro de um espaço fechado é "in" (in the kitchen, in Brazil). Sobre uma superfície ou linha é "on" (on the table, on the street, on the bus). Num ponto, endereço ou evento é "at" (at home, at the door, at a party). Quando travar, pergunte: estou dentro, em cima ou num ponto?',
    level: 'B1',
  },
  {
    id: 'no-articles',
    title: 'A língua sem artigo nenhum',
    question: 'Como digo "o livro" e "um livro" em russo, se não existe artigo?',
    targets: ['ru'],
    groups: [['ru'], ['en'], ['pt', 'es', 'de']],
    behavior: {
      ru: 'Não existe artigo, nem definido nem indefinido. "Книга" é livro, o livro ou um livro. Quando a diferença importa, ela vem da ORDEM: o que já é conhecido abre a frase, o que é novidade fica para o fim.',
      pt: 'Artigo obrigatório e ainda concordando em gênero e número: o/a/os/as, um/uma.',
      es: 'Igual ao português, com as mesmas duas séries.',
      de: 'Artigo obrigatório e ainda mudando de forma conforme o caso: der/den/dem/des.',
      en: 'Artigo obrigatório no singular contável (a/an), mas ausente em conceitos gerais e incontáveis — o sistema mais frouxo dos quatro.',
    },
    examples: [
      {
        gloss: 'o livro está na mesa — livro já conhecido',
        pt: 'O livro está na mesa.',
        en: 'The book is on the table.',
        es: 'El libro está en la mesa.',
        de: 'Das Buch liegt auf dem Tisch.',
        ru: 'Книга на столе.',
        note: 'Sem artigo e sem verbo: o russo corta as duas coisas que as outras quatro línguas consideram obrigatórias.',
      },
      {
        gloss: 'tem um livro na mesa — livro é novidade',
        pt: 'Tem um livro na mesa.',
        en: 'There is a book on the table.',
        es: 'Hay un libro en la mesa.',
        de: 'Auf dem Tisch liegt ein Buch.',
        ru: 'На столе книга.',
        note: 'Em russo mudou só a ordem: "книга" foi para o fim e virou a novidade. Onde as outras línguas trocam o artigo, o russo troca a posição.',
      },
    ],
    bridge:
      'Você já faz isso em português sem perceber, só que com o artigo junto: "o livro está na mesa" apresenta algo conhecido, "tem um livro na mesa" apresenta algo novo — e repare que a segunda também mudou a ordem, jogando o livro para depois do verbo. O russo ficou só com essa metade. Não é uma distinção que sumiu: é a mesma distinção carregada pela ordem em vez da palavrinha.',
    trap: {
      wrong: 'Одна книга на столе. (querendo dizer "tem um livro na mesa")',
      right: 'На столе книга.',
      why: '"Один" é o numeral UM, não o artigo indefinido. Usá-lo como artigo faz a frase dizer "um livro, e não dois".',
    },
    level: 'A1',
  },
  {
    id: 'aspect',
    title: 'Todo verbo russo vem em par',
    question: 'Por que cada verbo russo tem duas formas, como "делать" e "сделать"?',
    targets: ['ru'],
    groups: [['ru'], ['pt', 'es'], ['en'], ['de']],
    behavior: {
      ru: 'Os verbos vêm em PARES de aspecto. O imperfectivo (делать) é o processo, o hábito, a repetição; o perfectivo (сделать) é a ação concluída, com resultado. O perfectivo não tem presente: conjugado no presente, ele vira futuro.',
      pt: 'A mesma distinção existe, mas mora no TEMPO verbal: "fazia" contra "fiz". O verbo é um só.',
      es: 'Igual ao português: "hacía" contra "hice".',
      en: 'Aproxima-se com o contínuo ("I was doing" contra "I did"), mas sem a obrigação de escolher.',
      de: 'Praticamente não marca isso: "ich machte" serve para os dois sentidos e o contexto resolve.',
    },
    examples: [
      {
        gloss: 'eu fazia o dever de casa — processo, sem dizer se acabou',
        pt: 'Eu fazia o dever de casa.',
        en: 'I was doing my homework.',
        es: 'Hacía la tarea.',
        de: 'Ich machte die Hausaufgaben.',
        ru: 'Я делал домашнее задание.',
      },
      {
        gloss: 'eu fiz o dever de casa — acabou, está pronto',
        pt: 'Eu fiz o dever de casa.',
        en: 'I did my homework.',
        es: 'Hice la tarea.',
        de: 'Ich habe die Hausaufgaben gemacht.',
        ru: 'Я сделал домашнее задание.',
        note: 'Em russo mudou o VERBO (делал → сделал), não o tempo. Em português e espanhol mudou o tempo. Em alemão não mudou nada de essencial.',
      },
    ],
    bridge:
      'Esta distinção já está na sua cabeça — ela só mudou de lugar. Quando você escolhe entre "fazia" e "fiz", está escolhendo exatamente o que o russo escolhe entre делал e сделал: processo ou resultado. A diferença é que o português carrega isso na terminação do tempo verbal e o russo carrega no próprio verbo, antes de conjugar. Você não vai aprender um conceito novo; vai aprender a tomar a mesma decisão um passo mais cedo.',
    trap: {
      wrong: 'Я сделаю домашнее задание сейчас. (querendo dizer "estou fazendo agora")',
      right: 'Я делаю домашнее задание сейчас.',
      why: 'Perfectivo no presente não significa presente: significa futuro. "Сделаю" é "vou fazer (e terminar)". Para o que está em curso agora, só o imperfectivo serve.',
    },
    level: 'B1',
  },
  {
    id: 'motion-verbs',
    title: 'Ir a pé ou ir de carro',
    question: 'Por que o alemão me obriga a escolher como eu vou antes de dizer que vou?',
    targets: ['ru', 'de'],
    groups: [
      ['ru', 'de'],
      ['pt', 'es', 'en'],
    ],
    behavior: {
      ru: 'O verbo de movimento já diz o meio: идти/ходить é a pé, ехать/ездить é em veículo. E ainda separa trajeto determinado (идти) de ida e volta ou hábito (ходить).',
      de: 'O verbo já diz o meio: "gehen" é a pé e "fahren" é de veículo. A escolha é obrigatória.',
      pt: 'Um verbo só, "ir", para tudo. O meio, se importar, vem depois numa preposição: "de ônibus".',
      es: 'Igual ao português: "ir" cobre tudo.',
      en: 'Igual: "to go" cobre tudo, e o meio vem em "by bus", "on foot".',
    },
    examples: [
      {
        gloss: 'eu vou ao trabalho de ônibus',
        pt: 'Vou para o trabalho de ônibus.',
        en: 'I go to work by bus.',
        es: 'Voy al trabajo en autobús.',
        de: 'Ich fahre mit dem Bus zur Arbeit.',
        ru: 'Я еду на работу на автобусе.',
        note: 'O alemão já escolheu o verbo de veículo (fahren) antes de mencionar o ônibus. Português e inglês usam o verbo genérico e deixam o meio para o fim.',
      },
      {
        gloss: 'nós vamos ao cinema — a pé',
        pt: 'Nós vamos ao cinema.',
        en: 'We are going to the cinema.',
        es: 'Vamos al cine.',
        de: 'Wir gehen ins Kino.',
        ru: 'Мы идём в кино.',
        note: 'Aqui o alemão troca para o verbo de andar (gehen). Em português a frase é a mesma dos dois casos.',
      },
    ],
    bridge:
      'Você já tem essa escolha em português e em inglês, só que opcional: dá para dizer "vou andando" ou "vou de carro", e o inglês tem "walk" e "drive" ao lado de "go". O alemão só tornou obrigatório o que nas outras duas é detalhe: todo deslocamento pede gehen (a pé) ou fahren (de veículo). Antes de dizer "vou", pergunte-se: vou andando ou vou em alguma coisa?',
    trap: {
      wrong: 'Ich gehe nach Berlin. (querendo dizer "vou de trem a Berlim")',
      right: 'Ich fahre nach Berlin.',
      why: '"Gehen" é ir com os próprios pés. Dizer "ich gehe nach Berlin" anuncia uma caminhada até Berlim. Trem, carro ou ônibus pedem "fahren".',
    },
    level: 'A2',
  },
  {
    id: 'modal-verbs',
    title: 'Poder, dever, querer',
    question: 'Por que "I can to go" está errado?',
    targets: ['en', 'de'],
    groups: [
      ['en', 'de'],
      ['pt', 'es', 'ru'],
    ],
    behavior: {
      en: 'Modais (can, must, should) são seguidos de infinitivo SEM "to", e não levam -s na terceira pessoa.',
      de: 'Modais (können, müssen, wollen) mandam o segundo verbo, no infinitivo, para o FIM da frase.',
      pt: 'O verbo seguinte vai no infinitivo, logo depois: "posso ir".',
      es: 'Igual ao português: "puedo ir".',
      ru: 'Infinitivo logo depois, como em português. A pegadinha é outra: "должен" e "нужно" não são verbos, e a obrigação joga a pessoa para o dativo ("мне нужно").',
    },
    examples: [
      {
        gloss: 'eu posso ir',
        pt: 'Eu posso ir.',
        en: 'I can go.',
        es: 'Puedo ir.',
        de: 'Ich kann gehen.',
        ru: 'Я могу пойти.',
      },
      {
        gloss: 'eu tenho que trabalhar hoje',
        pt: 'Eu tenho que trabalhar hoje.',
        en: 'I must work today.',
        es: 'Tengo que trabajar hoy.',
        de: 'Ich muss heute arbeiten.',
        ru: 'Мне нужно сегодня работать.',
        note: 'Português e espanhol usam um verbo comum (tenho que, tengo que). O inglês usa um modal (must) ou "have to" — e só "have to" leva o "to".',
      },
    ],
    bridge:
      'Em português e espanhol, "poder" e "dever" são verbos como outros quaisquer: conjugam (posso, podes, pode) e ligam direto no infinitivo. Em inglês os modais são uma classe à parte, congelada: can, must e should nunca mudam de forma e nunca levam "to" depois. O infinitivo que vem em seguida é o puro, sem nada: "I can go", "she must work".',
    trap: {
      wrong: 'She can to go. / He cans go.',
      right: 'She can go.',
      why: 'Modal em inglês não leva "to" depois nem "-s" na terceira pessoa. São as duas únicas regras, e as duas contrariam o resto da língua.',
    },
    level: 'A2',
  },
];

/**
 * Quem confirma a intuicao do aluno e quem contrasta com ela.
 *
 * A preferencia e sempre por outro idioma de ESTUDO, nao pelo portugues: o
 * objetivo do modulo e usar os outros idiomas para aprender aquele. O
 * portugues so entra quando nenhum idioma de estudo serve -- e quando entra, e
 * sinal de que a comparacao mais util e mesmo com a lingua materna.
 */
export interface Support {
  /** Idioma que se comporta como o alvo. Null quando o alvo esta sozinho. */
  ally: Lang | null;
  /** Idioma que se comporta de forma diferente do alvo. */
  contrast: Lang | null;
}

export function supportFor(topic: ContrastTopic, target: Lang): Support {
  const own = topic.groups.find((g) => g.includes(target)) ?? [target];
  /*
   * So idiomas ativos e o portugues. Os idiomas que sairam ficam de fora de
   * vez: antes eles voltavam como contraste quando nenhum idioma ativo servia,
   * e o aluno encontrava "o russo faz diferente" sem estudar russo.
   * Sem idioma ativo que contraste, o contraste e o portugues; sem nenhum,
   * fica null e a tela ja sabe lidar com isso.
   */
  const ranked = ([...ACTIVE_LANGUAGES, 'pt'] as Lang[]).filter((l) => l !== target);

  return {
    ally: ranked.find((l) => own.includes(l)) ?? null,
    contrast: ranked.find((l) => !own.includes(l)) ?? null,
  };
}

/** Topicos que fazem sentido estudar tendo `target` como idioma alvo. */
export function topicsFor(target: Lang): ContrastTopic[] {
  return CONTRAST_TOPICS.filter((t) => t.targets.includes(target));
}

export function findTopic(id: string): ContrastTopic | undefined {
  return CONTRAST_TOPICS.find((t) => t.id === id);
}

export function isLang(value: string): value is Lang {
  return (
    value === 'pt' || value === 'en' || value === 'es' || value === 'de' || value === 'ru'
  );
}
