/**
 * A historia do Postcards.
 *
 * Voce e um viajante brasileiro escrevendo um guia de duas cidades. Maya te
 * guia por Portland, em ingles; Lucia, por Valencia, em espanhol. As duas sao
 * amigas e rivais -- cada uma jura que a cidade dela e melhor --, e voce e o
 * juiz.
 *
 * Cada capitulo e uma semana (7 fases) e cada fase rende um postal com UMA
 * frase, a mesma nos dois idiomas. Isso nao e enfeite: e a regra do produto
 * (a tarefa do dia ensina a mesma coisa nos dois idiomas) contada como
 * historia.
 *
 * O conteudo de estudo de cada dia continua vindo do planejador. A historia e
 * a moldura; o postal e a lembranca.
 */

export type Speaker = 'maya' | 'lucia' | 'you' | 'narrator';

export interface Line {
  who: Speaker;
  /** A fala, no idioma de quem fala (narrador e voce: portugues). */
  text: string;
  /** Traducao, quando a fala nao e em portugues. */
  pt?: string;
  /** Pose de quem fala. Sem ela, a cena escolhe pela pontuacao (`poseFor`). */
  pose?: 'idle' | 'talk' | 'cheer' | 'think';
}

export interface FaseStory {
  title: string;
  /** A frase do postal: a mesma ideia nos dois idiomas. */
  phrase: { en: string; es: string; pt: string };
  maya: { text: string; pt: string };
  lucia: { text: string; pt: string };
}

export interface Chapter {
  title: string;
  tagline: string;
  intro: Line[];
  fases: FaseStory[];
  outro: Line[];
}

export const SPEAKER: Record<Speaker, { name: string; lang: 'en' | 'es' | 'pt'; city?: string }> = {
  maya: { name: 'Maya', lang: 'en', city: 'Portland' },
  lucia: { name: 'Lucía', lang: 'es', city: 'Valência' },
  you: { name: 'Você', lang: 'pt' },
  narrator: { name: '', lang: 'pt' },
};

export const CHAPTERS: Chapter[] = [
  {
    title: 'A chegada',
    tagline: 'Duas cidades, uma aposta e você no meio.',
    intro: [
      {
        who: 'narrator',
        text: 'Você assinou o contrato: escrever um guia de duas cidades. Portland e Valência. Só tem um problema: você ainda mal fala as línguas.',
      },
      {
        who: 'maya',
        text: "Hey! You must be the writer. I'm Maya. Welcome to Portland, the best city you'll ever visit.",
        pt: 'Ei! Você deve ser quem vai escrever o guia. Eu sou a Maya. Bem-vindo a Portland, a melhor cidade que você vai visitar.',
      },
      {
        who: 'lucia',
        pose: 'cheer',
        text: '¡Hola! Soy Lucía. No le hagas caso: Valencia es mejor. Ya lo verás.',
        pt: 'Oi! Eu sou a Lucía. Não liga pra ela: Valência é melhor. Você vai ver.',
      },
      {
        who: 'maya',
        text: 'We made a bet. Your guide decides which city wins.',
        pt: 'Fizemos uma aposta. O seu guia decide qual cidade ganha.',
      },
      {
        who: 'lucia',
        text: 'Pero primero tienes que aprender a hablar. Una fase al día.',
        pt: 'Mas primeiro você precisa aprender a falar. Uma fase por dia.',
      },
      { who: 'you', text: 'Fechado. Uma fase por dia, um postal por fase.', pose: 'cheer' },
    ],
    fases: [
      {
        title: 'Prazer em conhecer',
        phrase: { en: 'Nice to meet you. I just got here.', es: 'Mucho gusto. Acabo de llegar.', pt: 'Prazer. Acabei de chegar.' },
        maya: { text: 'Rule one in Portland: say hi to everyone. Even the dogs.', pt: 'Regra um em Portland: cumprimente todo mundo. Até os cachorros.' },
        lucia: { text: 'En Valencia saludamos con dos besos. ¡Prepárate!', pt: 'Em Valência a gente cumprimenta com dois beijos. Se prepara!' },
      },
      {
        title: 'O primeiro café',
        phrase: { en: 'Can I get a coffee, please?', es: '¿Me pones un café, por favor?', pt: 'Me vê um café, por favor?' },
        maya: { text: "We take coffee very seriously here. Don't ask for sugar.", pt: 'A gente leva café muito a sério aqui. Não peça açúcar.' },
        lucia: { text: 'Aquí el café es corto, fuerte y rápido. Como yo.', pt: 'Aqui o café é curto, forte e rápido. Como eu.' },
      },
      {
        title: 'Onde fica?',
        phrase: { en: 'Excuse me, where is the station?', es: 'Perdona, ¿dónde está la estación?', pt: 'Com licença, onde fica a estação?' },
        maya: { text: 'If you get lost, follow the bikes. They always know the way.', pt: 'Se você se perder, siga as bicicletas. Elas sempre sabem o caminho.' },
        lucia: { text: 'Si te pierdes, pregunta. Aquí todo el mundo habla. Mucho.', pt: 'Se você se perder, pergunte. Aqui todo mundo fala. Muito.' },
      },
      {
        title: 'Quanto custa?',
        phrase: { en: 'How much is this?', es: '¿Cuánto cuesta esto?', pt: 'Quanto custa isto?' },
        maya: { text: 'The Saturday market is my favorite place. Bring cash.', pt: 'A feira de sábado é o meu lugar favorito. Leve dinheiro.' },
        lucia: { text: 'En el Mercado Central primero se mira. Luego se pregunta el precio.', pt: 'No Mercado Central primeiro se olha. Depois se pergunta o preço.' },
      },
      {
        title: 'Com fome',
        phrase: { en: "I'm hungry. What do you recommend?", es: 'Tengo hambre. ¿Qué me recomiendas?', pt: 'Estou com fome. O que você recomenda?' },
        maya: { text: "Food carts. Hundreds of them. You're welcome.", pt: 'Food carts. Centenas deles. De nada.' },
        lucia: { text: 'Paella. Pero la de verdad, sin chorizo. Nunca con chorizo.', pt: 'Paella. Mas a de verdade, sem chouriço. Nunca com chouriço.' },
      },
      {
        title: 'Não entendi',
        phrase: { en: 'Sorry, can you say that again?', es: 'Perdona, ¿puedes repetir?', pt: 'Desculpa, pode repetir?' },
        maya: { text: "Nobody understands everything. Just ask again. It's fine.", pt: 'Ninguém entende tudo. É só perguntar de novo. Tudo bem.' },
        lucia: { text: 'Hablo rápido, lo sé. Pídeme que repita. No muerdo.', pt: 'Eu falo rápido, eu sei. Me pede pra repetir. Eu não mordo.' },
      },
      {
        title: 'O primeiro veredito',
        phrase: { en: 'I like it here.', es: 'Me gusta estar aquí.', pt: 'Eu gosto daqui.' },
        maya: { text: 'One week! So, which city is winning?', pt: 'Uma semana! E aí, qual cidade está ganhando?' },
        lucia: { text: 'No contestes todavía. Lo mejor empieza ahora.', pt: 'Não responda ainda. O melhor começa agora.' },
      },
    ],
    outro: [
      { who: 'narrator', text: 'Primeira semana no caderno. Sete postais, e nenhuma das duas aceita empate.' },
      { who: 'maya', text: 'Seven days. You already sound different.', pt: 'Sete dias. Você já está soando diferente.' },
      { who: 'lucia', text: 'Y esto solo es el principio. Mañana, más.', pt: 'E isso é só o começo. Amanhã tem mais.' },
    ],
  },
  {
    title: 'A rotina',
    tagline: 'Horários, ônibus, chuva e laranjas.',
    intro: [
      { who: 'narrator', text: 'Segunda semana. Você já sabe pedir café. Agora precisa sobreviver a um dia inteiro.' },
      { who: 'maya', text: 'Time to live like a local. Step one: wake up early.', pt: 'Hora de viver como alguém daqui. Passo um: acordar cedo.' },
      { who: 'lucia', text: 'Paso uno: no madrugar. Aquí la vida empieza tarde.', pt: 'Passo um: não madrugar. Aqui a vida começa tarde.' },
    ],
    fases: [
      {
        title: 'Que horas abre?',
        phrase: { en: 'What time does it open?', es: '¿A qué hora abre?', pt: 'Que horas abre?' },
        maya: { text: 'Everything opens early here. And closes early. Sorry.', pt: 'Tudo abre cedo aqui. E fecha cedo. Foi mal.' },
        lucia: { text: 'Aquí cerramos a mediodía. La siesta es sagrada.', pt: 'Aqui a gente fecha ao meio-dia. A sesta é sagrada.' },
      },
      {
        title: 'De ônibus',
        phrase: { en: 'Does this bus go downtown?', es: '¿Este autobús va al centro?', pt: 'Este ônibus vai para o centro?' },
        maya: { text: 'Take the streetcar. Or better: rent a bike.', pt: 'Pegue o bonde. Ou melhor: alugue uma bicicleta.' },
        lucia: { text: 'El metro es fácil. Pero andando se ve más.', pt: 'O metrô é fácil. Mas andando se vê mais.' },
      },
      {
        title: 'Como está o tempo?',
        phrase: { en: "What's the weather like today?", es: '¿Qué tiempo hace hoy?', pt: 'Como está o tempo hoje?' },
        maya: { text: 'It rains nine months a year. We call it liquid sunshine.', pt: 'Chove nove meses por ano. A gente chama de sol líquido.' },
        lucia: { text: 'Aquí hay sol trescientos días al año. Solo digo eso.', pt: 'Aqui tem sol trezentos dias por ano. Só digo isso.' },
      },
      {
        title: 'Na feira',
        phrase: { en: "I'd like half a kilo of oranges.", es: 'Quería medio kilo de naranjas.', pt: 'Queria meio quilo de laranjas.' },
        maya: { text: 'Oranges? Here? Try the berries instead.', pt: 'Laranjas? Aqui? Prove as frutas vermelhas.' },
        lucia: { text: 'Las naranjas de Valencia son las mejores del mundo. Es un hecho.', pt: 'As laranjas de Valência são as melhores do mundo. É um fato.' },
      },
      {
        title: 'Fazendo planos',
        phrase: { en: 'What are you doing this weekend?', es: '¿Qué haces este fin de semana?', pt: 'O que você vai fazer neste fim de semana?' },
        maya: { text: "Hiking on Saturday. You're coming. No excuses.", pt: 'Trilha no sábado. Você vem. Sem desculpas.' },
        lucia: { text: 'El domingo, playa y paella con mi familia. Vente con nosotros.', pt: 'No domingo, praia e paella com a minha família. Vem com a gente.' },
      },
      {
        title: 'Ontem',
        phrase: { en: 'Yesterday I walked a lot.', es: 'Ayer caminé mucho.', pt: 'Ontem eu caminhei muito.' },
        maya: { text: "Tell me about your day. In English. I'll wait.", pt: 'Me conta do seu dia. Em inglês. Eu espero.' },
        lucia: { text: 'Cuéntame qué hiciste ayer. Despacio, sin miedo.', pt: 'Me conta o que você fez ontem. Devagar, sem medo.' },
      },
      {
        title: 'O segundo veredito',
        phrase: { en: "I'm starting to feel at home.", es: 'Empiezo a sentirme en casa.', pt: 'Estou começando a me sentir em casa.' },
        maya: { text: "Two weeks. You don't look lost anymore.", pt: 'Duas semanas. Você não parece mais perdido.' },
        lucia: { text: 'Ya casi pareces de aquí. Casi.', pt: 'Você já quase parece daqui. Quase.' },
      },
    ],
    outro: [
      { who: 'narrator', text: 'Você já tem rotina em duas cidades. O guia ganhou o segundo capítulo.' },
      { who: 'lucia', text: 'Ahora viene lo importante: la gente.', pt: 'Agora vem o importante: as pessoas.' },
      { who: 'maya', text: 'For once, she is right.', pt: 'Pela primeira vez, ela tem razão.', pose: 'think' },
    ],
  },
  {
    title: 'Gente',
    tagline: 'Família, convites e quem chega atrasado.',
    intro: [
      { who: 'narrator', text: 'Terceira semana. Cidade nenhuma é feita de prédios. Hora de conhecer quem mora nelas.' },
      { who: 'maya', text: 'My friends want to meet you. They are loud. You will love them.', pt: 'Meus amigos querem te conhecer. Eles são barulhentos. Você vai adorar.' },
      { who: 'lucia', text: 'Mi abuela ya te ha hecho comida. No puedes decir que no.', pt: 'Minha avó já fez comida pra você. Você não pode dizer não.' },
    ],
    fases: [
      {
        title: 'Minha família',
        phrase: { en: 'My family lives in Brazil.', es: 'Mi familia vive en Brasil.', pt: 'Minha família mora no Brasil.' },
        maya: { text: "My brother runs a food cart. Best tacos in town. Don't tell Lucía.", pt: 'Meu irmão tem um food cart. Os melhores tacos da cidade. Não conta pra Lucía.' },
        lucia: { text: 'En mi familia somos doce a la mesa. Los domingos, más.', pt: 'Na minha família somos doze à mesa. Aos domingos, mais.' },
      },
      {
        title: 'Do que você gosta?',
        phrase: { en: 'I love music. And you?', es: 'Me encanta la música. ¿Y a ti?', pt: 'Eu adoro música. E você?' },
        maya: { text: "There's a concert every night here. Pick one.", pt: 'Tem show toda noite aqui. Escolhe um.' },
        lucia: { text: '¿Te gusta bailar? Da igual. Vas a bailar.', pt: 'Você gosta de dançar? Tanto faz. Você vai dançar.' },
      },
      {
        title: 'Ao telefone',
        phrase: { en: 'Can you hear me?', es: '¿Me oyes?', pt: 'Está me ouvindo?' },
        maya: { text: 'Call me anytime. Really. I like talking.', pt: 'Me liga quando quiser. Sério. Eu gosto de conversar.' },
        lucia: { text: 'Llámame cuando quieras. Hablar es gratis.', pt: 'Me liga quando quiser. Falar é de graça.' },
      },
      {
        title: 'Um convite',
        phrase: { en: 'Do you want to come with us?', es: '¿Quieres venir con nosotros?', pt: 'Quer vir com a gente?' },
        maya: { text: 'Game night at my place. Bring snacks.', pt: 'Noite de jogos lá em casa. Traz petiscos.' },
        lucia: { text: 'Cena en casa a las diez. Sí, a las diez. Es pronto.', pt: 'Jantar lá em casa às dez. Sim, às dez. É cedo.' },
      },
      {
        title: 'Desculpa o atraso',
        phrase: { en: "Sorry I'm late.", es: 'Perdón por llegar tarde.', pt: 'Desculpa o atraso.' },
        maya: { text: "You're five minutes late. In Portland, that's rude.", pt: 'Você está cinco minutos atrasado. Em Portland, isso é falta de educação.' },
        lucia: { text: '¿Media hora tarde? Tranqui, llegas pronto.', pt: 'Meia hora de atraso? Relaxa, você chegou cedo.' },
      },
      {
        title: 'Concordo',
        phrase: { en: "I think you're right.", es: 'Creo que tienes razón.', pt: 'Acho que você tem razão.' },
        maya: { text: 'Finally, someone with good taste.', pt: 'Finalmente, alguém com bom gosto.' },
        lucia: { text: 'No le des la razón tan rápido.', pt: 'Não dê razão pra ela tão rápido.' },
      },
      {
        title: 'O terceiro veredito',
        phrase: { en: 'I have friends here now.', es: 'Ahora tengo amigos aquí.', pt: 'Agora eu tenho amigos aqui.' },
        maya: { text: 'Three weeks. You are one of us now.', pt: 'Três semanas. Agora você é um de nós.' },
        lucia: { text: 'Mi abuela pregunta cuándo vuelves. Eso es ganar.', pt: 'Minha avó pergunta quando você volta. Isso é ganhar.' },
      },
    ],
    outro: [
      { who: 'narrator', text: 'O guia agora tem nomes, mesas cheias e dois grupos de amigos. Falta o teste de verdade: quando algo dá errado.' },
      { who: 'maya', text: 'Something always goes wrong when you travel.', pt: 'Sempre dá alguma coisa errada quando a gente viaja.' },
      { who: 'lucia', text: 'Y ahí es donde se aprende de verdad.', pt: 'E é aí que se aprende de verdade.' },
    ],
  },
  {
    title: 'Imprevistos',
    tagline: 'Mochila perdida, dor de cabeça e passagem trocada.',
    intro: [
      { who: 'narrator', text: 'Quarta semana. Você acorda e a mochila não está onde deixou.' },
      { who: 'maya', text: "Okay. Don't panic. We'll fix this. In English.", pt: 'Ok. Sem pânico. A gente resolve isso. Em inglês.' },
      { who: 'lucia', text: 'Tranqui. Todo tiene solución. En español, claro.', pt: 'Relaxa. Tudo tem solução. Em espanhol, claro.' },
    ],
    fases: [
      {
        title: 'Perdi a mochila',
        phrase: { en: "I can't find my backpack.", es: 'No encuentro mi mochila.', pt: 'Não encontro a minha mochila.' },
        maya: { text: 'Where did you see it last?', pt: 'Onde você viu ela pela última vez?' },
        lucia: { text: '¿Dónde la viste por última vez?', pt: 'Onde você viu ela pela última vez?' },
      },
      {
        title: 'Na farmácia',
        phrase: { en: 'I have a headache.', es: 'Me duele la cabeza.', pt: 'Estou com dor de cabeça.' },
        maya: { text: 'Too much coffee? It happens to the best of us.', pt: 'Café demais? Acontece com os melhores.' },
        lucia: { text: 'Eso es el sol. O la falta de siesta.', pt: 'Isso é o sol. Ou a falta de sesta.' },
      },
      {
        title: 'Pode me ajudar?',
        phrase: { en: 'Could you help me, please?', es: '¿Podría ayudarme, por favor?', pt: 'Poderia me ajudar, por favor?' },
        maya: { text: 'People here love to help. Just ask nicely.', pt: 'As pessoas aqui adoram ajudar. É só pedir com jeito.' },
        lucia: { text: 'Aquí se ayuda a todo el mundo. Aunque no lo pidas.', pt: 'Aqui todo mundo é ajudado. Mesmo sem pedir.' },
      },
      {
        title: 'Tem um problema',
        phrase: { en: "There's a problem with my room.", es: 'Hay un problema con mi habitación.', pt: 'Tem um problema com o meu quarto.' },
        maya: { text: 'Be polite but firm. That works everywhere.', pt: 'Seja educado, mas firme. Funciona em qualquer lugar.' },
        lucia: { text: 'Dilo con una sonrisa. Pero dilo.', pt: 'Fale com um sorriso. Mas fale.' },
      },
      {
        title: 'Mudando de plano',
        phrase: { en: 'Can I change my ticket?', es: '¿Puedo cambiar mi billete?', pt: 'Posso trocar a minha passagem?' },
        maya: { text: 'Plans change. Good travelers change with them.', pt: 'Planos mudam. Bons viajantes mudam junto.' },
        lucia: { text: 'El tren puede esperar. La paella, no.', pt: 'O trem pode esperar. A paella, não.' },
      },
      {
        title: 'Deu certo',
        phrase: { en: 'Everything worked out.', es: 'Todo salió bien.', pt: 'Deu tudo certo.' },
        maya: { text: 'See? You handled it. In English!', pt: 'Viu? Você resolveu. Em inglês!' },
        lucia: { text: 'Y la mochila apareció. Estaba en casa de mi abuela.', pt: 'E a mochila apareceu. Estava na casa da minha avó.' },
      },
      {
        title: 'O quarto veredito',
        phrase: { en: 'Now I can manage on my own.', es: 'Ahora ya me las arreglo.', pt: 'Agora eu me viro.' },
        maya: { text: 'A month ago you could barely order coffee.', pt: 'Um mês atrás você mal conseguia pedir um café.' },
        lucia: { text: 'Y ahora discutes conmigo en español. Estoy orgullosa.', pt: 'E agora você discute comigo em espanhol. Estou orgulhosa.' },
      },
    ],
    outro: [
      { who: 'narrator', text: 'Um mês de viagem. Vinte e oito postais. E a aposta continua sem vencedora.' },
      { who: 'maya', text: 'The guide is not finished. Neither are we.', pt: 'O guia não acabou. Nem a gente.' },
      { who: 'lucia', text: 'Seguimos. Todavía tengo mucho que enseñarte.', pt: 'Seguimos. Ainda tenho muito pra te mostrar.' },
    ],
  },
];

/**
 * O capitulo de uma posicao da jornada.
 *
 * A historia escrita cobre as primeiras semanas. Depois dela os capitulos
 * voltam em ciclo -- "de volta a" -- em vez de o mapa acabar: quem estuda todo
 * dia nao pode ficar sem fase porque o roteiro terminou.
 */
export function chapterAt(index: number): Chapter & { number: number; revisit: boolean } {
  const base = CHAPTERS[index % CHAPTERS.length];
  return { ...base, number: index + 1, revisit: index >= CHAPTERS.length };
}

/* ------------------------------------------------------------------ vistos */

const SEEN_KEY = 'postcards.seen';

function seen(): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(SEEN_KEY) ?? '[]') as string[]);
  } catch {
    return new Set();
  }
}

/** Cenas ja assistidas neste aparelho: a historia nao se repete a cada visita. */
export function hasSeen(sceneId: string): boolean {
  return seen().has(sceneId);
}

export function markSeen(sceneId: string) {
  const all = seen();
  all.add(sceneId);
  try {
    localStorage.setItem(SEEN_KEY, JSON.stringify([...all]));
  } catch {
    // Sem armazenamento (aba anonima): a cena so repete, nada quebra.
  }
}

/** As duas falas que abrem uma fase, como cena. */
export function faseScene(fase: FaseStory): Line[] {
  return [
    { who: 'maya', text: fase.maya.text, pt: fase.maya.pt },
    { who: 'lucia', text: fase.lucia.text, pt: fase.lucia.pt },
  ];
}
