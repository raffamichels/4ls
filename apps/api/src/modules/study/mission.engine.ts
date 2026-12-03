import { Pillar } from '@prisma/client';

/**
 * Daily Mission Engine (planejador deterministico).
 *
 * Este planejador nao usa IA de proposito: a plataforma precisa nascer
 * funcional antes de nascer inteligente. A IA entra depois como refinamento
 * opcional (ver StudyService.planWithAi), e se ela falhar o usuario ainda
 * recebe uma sessao coerente.
 *
 * A logica central e simples e auditavel: o dia tem forma fixa e curta (ver
 * `SESSION_MAX_MINUTES`) e uma unica vaga variavel, o foco, que vai para a
 * competencia de maior necessidade. Isso e o que permite responder "por que
 * isto hoje?".
 */

export interface LanguageState {
  code: string;
  name: string;
  level: string;
  minutesPerDay: number;
  dueReviews: number;
  /** Subcompetencias 0-100. */
  skills: {
    listening: number;
    reading: number;
    writing: number;
    speaking: number;
    vocabScore: number;
    grammar: number;
  };
  /** Categorias de erro abertas, com contagem de ocorrencias. */
  errorCounts: Record<string, number>;
  /** Tipos usados nas ultimas sessoes, do mais recente ao mais antigo. */
  recentTypes: string[];
  /**
   * O idioma ainda tem alfabeto pendente.
   *
   * Enquanto for verdade, o bloco de estrutura do dia cede o lugar ao alfabeto:
   * ensinar ordem de frase a quem nao decodifica os caracteres faz o aluno
   * decorar o DESENHO da frase, nao le-la.
   */
  needsAlphabet: boolean;
  /**
   * O idioma ainda tem fundamentos pendentes.
   *
   * O degrau seguinte ao alfabeto, e por isso um campo separado: saber ler os
   * caracteres nao ensina que peca vai onde. Enquanto for verdade, o bloco de
   * estrutura cede o lugar aos fundamentos -- a aula de estrutura fala de uma
   * regra de frase pressupondo que o aluno ja tem pronome, verbo e ordem, e
   * quem nao tem nenhum dos tres nao a acompanha.
   */
  needsFoundation: boolean;
  /**
   * O idioma marca caso no substantivo (alemao e russo).
   *
   * Sem esta bandeira o ranqueamento ofereceria "casos do ingles" -- um assunto
   * que nao existe -- e ainda gastaria com ele a vaga de um bloco que ensinaria
   * alguma coisa. Ela vem do catalogo de morfologia, nao do progresso do aluno:
   * e um fato sobre a lingua, nao sobre ele.
   */
  hasMorphology: boolean;
  /**
   * Ocorrencias abertas de erro com origem NOUTRO idioma que ele estuda.
   *
   * E o que decide se o bloco de armadilhas concorre hoje. Zero significa que
   * nao ha interferencia diagnosticada -- e um bloco de desambiguacao sem par
   * confuso para desambiguar treinaria uma confusao que ele nao tem.
   */
  interferenceErrors: number;
}

export interface PlannedActivity {
  languageCode: string;
  pillar: Pillar;
  type: string;
  plannedMinutes: number;
  reason: string;
}

export interface MissionPlan {
  totalMinutes: number;
  rationale: string;
  activities: PlannedActivity[];
}

/** De qual pilar cada tipo de atividade faz parte. */
const PILLAR_BY_TYPE: Record<string, Pillar> = {
  review: Pillar.LEARN,
  vocabulary: Pillar.LEARN,
  structure: Pillar.LEARN,
  alphabet: Pillar.LEARN,
  foundation: Pillar.LEARN,
  // Ver a mesma frase nos quatro idiomas e aula: o aluno recebe o contraste.
  contrast: Pillar.LEARN,
  // Produzir a mesma frase nos quatro de memoria e uso, nao apresentacao.
  compare: Pillar.LIVE,
  // Producao livre e uso real da lingua, nao treino de forma.
  production: Pillar.LIVE,
  grammar: Pillar.LEARN,
  // Produzir a forma certa e treino de gramatica, como estrutura.
  morphology: Pillar.LEARN,
  // Escolher entre a forma certa e a importada e treino, nao apresentacao.
  traps: Pillar.LEARN,
  listening: Pillar.LISTEN,
  dictation: Pillar.LISTEN,
  reading: Pillar.LISTEN,
  speaking: Pillar.LIVE,
  // Repetir em voz alta uma frase pronta e uso da lingua, como falar.
  shadowing: Pillar.LIVE,
  writing: Pillar.LIVE,
  tutor: Pillar.LIVE,
  assessment: Pillar.LEVEL_UP,
  // O chefe de fase e literalmente subir de nivel. Ele nunca e planejado: entra
  // so pela porta da pratica livre, quando o aluno decide encara-lo.
  promotion: Pillar.LEVEL_UP,
};

/** Categorias de erro que puxam cada tipo de atividade para cima. */
const ERROR_TO_TYPE: Record<string, string> = {
  VOCABULARY: 'vocabulary',
  FALSE_COGNATE: 'vocabulary',
  GRAMMAR: 'grammar',
  WORD_ORDER: 'grammar',
  ARTICLE: 'grammar',
  TENSE: 'grammar',
  PREPOSITION: 'grammar',
  // Ditado ataca ortografia melhor que escrita livre: ouvir e escrever forca
  // a grafia exata, enquanto num texto proprio o aluno desvia da palavra que
  // nao sabe escrever.
  SPELLING: 'dictation',
  PRONUNCIATION: 'speaking',
  COMPREHENSION: 'listening',
};

/**
 * Categorias de erro que puxam um SEGUNDO tipo para cima, alem do principal.
 *
 * Artigo e preposicao continuam apontando para gramatica, e isso nao muda: em
 * ingles e espanhol e ali mesmo que o erro se resolve. Mas em alemao e russo os
 * dois sao quase sempre o mesmo erro -- o caso errado --, e quem erra "mit der
 * Mann" nao precisa de uma aula de gramatica, precisa produzir dativo vinte
 * vezes. Como `morphology` nem concorre nos idiomas sem caso, o reforco so tem
 * efeito onde ele significa alguma coisa.
 */
const SECONDARY_ERROR_TO_TYPE: Record<string, string> = {
  ARTICLE: 'morphology',
  PREPOSITION: 'morphology',
};

/** Subcompetencia que governa a necessidade de cada tipo. */
const SKILL_BY_TYPE: Record<string, keyof LanguageState['skills']> = {
  vocabulary: 'vocabScore',
  // Montar frase e gramatica aplicada: o dominio aparece ali.
  structure: 'grammar',
  // Ligar caractere a som e leitura na sua forma mais basica.
  alphabet: 'reading',
  // Fundamentos e montagem de frase na forma mais basica: gramatica, como
  // estrutura -- e o mesmo campo, para o bloco nao melhorar uma nota que
  // ninguem consulta para decidir o dia seguinte.
  foundation: 'grammar',
  // Comparar a ordem das pecas entre os quatro idiomas move gramatica.
  contrast: 'grammar',
  // Produzir a mesma frase nos quatro de memoria e escrita, como a producao.
  compare: 'writing',
  grammar: 'grammar',
  // A terminacao errada com a ordem certa e erro de gramatica -- e o mesmo
  // campo que o bloco move ao ser concluido.
  morphology: 'grammar',
  // Interferencia se manifesta como erro de gramatica, de artigo e de
  // vocabulario; gramatica e o campo que o motor ja usa para os tres.
  traps: 'grammar',
  listening: 'listening',
  // Ditado depende de escuta, mas concorre em separado -- a penalidade de
  // repeticao e o que faz um alternar com o outro entre as sessoes.
  dictation: 'listening',
  reading: 'reading',
  speaking: 'speaking',
  // Shadowing move fala, mas concorre em separado -- a penalidade de repeticao
  // e o que faz um alternar com o outro entre as sessoes, como escuta e ditado.
  shadowing: 'speaking',
  writing: 'writing',
  tutor: 'speaking',
};

/** Pilar de um tipo de atividade, para quem cria blocos fora do planejador. */
export function pillarForType(type: string): Pillar {
  return PILLAR_BY_TYPE[type] ?? Pillar.LEARN;
}

/**
 * Blocos que todo idioma recebe TODO dia, antes de qualquer ranqueamento.
 *
 * Nao sao os blocos mais "necessarios" pela pontuacao -- sao os dois que
 * sustentam a promessa do produto, e por isso nao competem por vaga:
 *
 * - `structure` porque saber o significado da palavra nao ensina a montar a
 *   frase. Sem ela o aluno junta palavras certas numa ordem que nenhum nativo
 *   usaria, e isso nao melhora sozinho com mais vocabulario.
 * - `vocabulary` porque e o bloco que entrega os conceitos do dia, e os
 *   conceitos do dia sao os MESMOS nos quatro idiomas. Se um idioma ficar sem
 *   ele, aquele idioma perde o conceito e a rede se rompe exatamente onde ela
 *   deveria segurar.
 *
 * A ordem importa: estrutura antes de vocabulario, para o aluno ja receber as
 * palavras novas sabendo onde encaixa-las.
 */
const DAILY_TYPES = ['structure', 'vocabulary'] as const;

/**
 * Os blocos que podem substituir `structure` enquanto o idioma ainda nao chegou
 * la. Ocupam a MESMA vaga, em vez de somar uma terceira: o tempo do idioma nao
 * cresceu, e a aula de frase pode esperar -- ler e saber montar, nao.
 */
const ALPHABET_TYPE = 'alphabet';
const FOUNDATION_TYPE = 'foundation';

/**
 * Qual bloco ocupa a vaga de `structure` neste idioma hoje.
 *
 * A ordem entre os dois nao e negociavel, e e por isso que ela vive aqui em vez
 * de dentro de cada servico: no russo, quem ainda nao decodifica os caracteres
 * nao tem o que fazer numa aula que monta frases em cirilico. Alfabeto primeiro,
 * fundamentos depois, estrutura por ultimo. No alemao o primeiro degrau nao
 * existe (ele ja le alfabeto latino), entao a trilha comeca direto no segundo.
 */
function structureSlotFor(
  state: Pick<LanguageState, 'needsAlphabet' | 'needsFoundation'>,
): string {
  if (state.needsAlphabet) return ALPHABET_TYPE;
  if (state.needsFoundation) return FOUNDATION_TYPE;
  return 'structure';
}

/** Os blocos obrigatorios deste idioma hoje, na ordem. */
export function dailyTypesFor(
  state: Pick<LanguageState, 'needsAlphabet' | 'needsFoundation'>,
): string[] {
  const slot = structureSlotFor(state);
  return DAILY_TYPES.map((type) => (type === 'structure' ? slot : type));
}

/** Tipos que podem ser iniciados avulso, pelo botao de pratica livre. */
export const PRACTICABLE_TYPES = [
  // A prova do capitulo pode ser refeita ate render o visto.
  'boss',
  // A volta a uma fase antiga, pedida no passaporte ou no diario.
  'revisit',
  'review',
  'alphabet',
  'foundation',
  'structure',
  'vocabulary',
  'morphology',
  'traps',
  'production',
  'grammar',
  'listening',
  'dictation',
  'speaking',
  'shadowing',
  'writing',
  'reading',
  'tutor',
] as const;

/**
 * Teto da sessao do dia, em minutos.
 *
 * A sessao antiga distribuia uma hora: cada idioma recebia revisao, estrutura,
 * vocabulario e mais dois blocos de competencia, e o dia passava de doze
 * blocos. O que alongava o dia nao era a profundidade de cada exercicio, era
 * a LARGURA -- cada idioma passava por quase todas as competencias, todo dia.
 *
 * Agora o dia tem forma fixa e curta: um nucleo que nunca sai (a frase do dia
 * nos dois idiomas, a regra de frase de cada um, os conceitos do dia) e UM foco
 * de competencia, que roda entre os dias. A profundidade de cada bloco e a
 * mesma de antes; o que caiu foi a repeticao diaria de todas as competencias,
 * que agora se cobrem ao longo da semana.
 *
 * O `dailyMinutes` do aluno continua valendo como teto menor (um dia de 10
 * minutos perde o foco e fica so com o nucleo), mas nunca como teto maior:
 * quem quer mais abre a pratica livre.
 */
export const SESSION_MAX_MINUTES = 15;

/**
 * Minutos de cada bloco do dia.
 *
 * Sao estimativas do tempo REAL, e e por elas que os blocos se dimensionam: o
 * front deriva o numero de itens de `plannedMinutes` (ver `itemsFor` no web).
 * Um bloco de 2 minutos serve 3 drills; o mesmo bloco aberto pela pratica livre,
 * com 5 minutos, serve a licao inteira.
 */
const MINUTES = {
  contrast: 1,
  compare: 2,
  review: 1,
  structure: 2,
  vocabulary: 2,
  focus: 3,
  focusMin: 2,
  production: 5,
  assessment: 6,
} as const;

/**
 * Competencias que podem ocupar o foco do dia.
 *
 * Ficam de fora os blocos sem fim definido: escrita livre e conversa com o
 * tutor abrem outra tela e duram o quanto o aluno quiser -- num dia de quinze
 * minutos eles sozinhos estourariam o teto. A escrita continua presente todo
 * dia na comparacao (produzir a frase nos dois de memoria) e toda semana na
 * producao; os dois seguem alcancaveis pela pratica livre.
 */
const FOCUS_TYPES = [
  'listening',
  'dictation',
  'reading',
  'speaking',
  'shadowing',
  'grammar',
  'morphology',
  'traps',
] as const;

export interface PlanOptions {
  /**
   * Inclui a avaliacao periodica nesta sessao.
   *
   * Quem decide e o StudyService: mensal, e so quando existe material
   * descansado o bastante para cobrar. Prova que abre vazia ensina o aluno a
   * pular a proxima.
   */
  includeAssessment?: boolean;
  /**
   * Inclui o bloco de producao cruzada nesta sessao.
   *
   * Quem decide e o StudyService, olhando quando foi a ultima: semanal, nao
   * diaria. Diaria cansaria e, pior, mediria memoria de curto prazo -- a
   * producao livre so diz alguma coisa sobre conceitos que ja assentaram.
   */
  includeProduction?: boolean;
}

/**
 * Monta o dia. A ordem, e o porque de cada posicao:
 *
 * 1. `assessment` (mensal) -- medir antes de ensinar, para a aula de hoje nao
 *    vazar para a prova.
 * 2. `contrast` -- a frase do dia nos dois idiomas, lado a lado. Apresentacao
 *    guiada, por isso abre.
 * 3. Por idioma, em bloco: revisao vencida, regra de frase, conceitos do dia.
 *    Bloquear DENTRO da lingua e intercalar ENTRE elas.
 * 4. Foco do dia -- uma competencia, num idioma, escolhida pela necessidade.
 * 5. `production` (semanal) -- livre, sem alternativa na tela; exige o
 *    aquecimento dos blocos anteriores.
 * 6. `compare` -- produzir a frase do dia nos dois de memoria. Fecha o dia.
 *
 * Producao e prova nao SOMAM ao dia: ocupam o lugar do foco e dos conceitos
 * novos. Dia de producao e dia de usar o que ja assentou, nao de receber
 * conceito novo -- e e isso que mantem o teto de quinze minutos.
 */
export function planSession(
  allLanguages: LanguageState[],
  totalMinutes: number,
  options: PlanOptions = {},
): MissionPlan {
  // Idioma com zero minutos declarados esta pausado pelo aluno.
  const languages = allLanguages.filter((l) => l.minutesPerDay > 0);
  if (languages.length === 0) {
    return { totalMinutes: 0, rationale: 'Nenhum idioma ativo hoje.', activities: [] };
  }

  const cap = Math.min(totalMinutes, SESSION_MAX_MINUTES);
  const owner = languages[0].code;
  const multi = languages.length >= 2;

  // A prova e mensal e a producao semanal; no raro dia em que as duas vencem
  // juntas, a prova vai e a producao espera ate amanha (ela e contada pela
  // atividade criada, entao continua vencida).
  const assessment = Boolean(options.includeAssessment && multi);
  const production = Boolean(options.includeProduction && multi && !assessment);
  const special = assessment || production;

  const activities: PlannedActivity[] = [];

  if (assessment) {
    activities.push(block(owner, 'assessment', MINUTES.assessment, DAILY_REASON.assessment));
  }

  if (multi) {
    activities.push(block(owner, 'contrast', MINUTES.contrast, DAILY_REASON.contrast));
  }

  for (const language of languages) {
    if (language.dueReviews > 0) {
      const shown = Math.min(language.dueReviews, REVIEW_CARDS);
      activities.push(
        block(
          language.code,
          'review',
          MINUTES.review,
          language.dueReviews > REVIEW_CARDS
            ? `${shown} dos ${language.dueReviews} itens vencidos -- os mais atrasados primeiro.`
            : `${language.dueReviews} ${language.dueReviews === 1 ? 'item vencido' : 'itens vencidos'} de revisao.`,
        ),
      );
    }

    for (const type of dailyTypesFor(language)) {
      // Em dia de producao ou prova os conceitos novos esperam: o dia e de usar
      // o que ja foi aprendido, e somar os dois estouraria o teto.
      if (type === 'vocabulary' && special) continue;
      const minutes = type === 'vocabulary' ? MINUTES.vocabulary : MINUTES.structure;
      activities.push(block(language.code, type, minutes, DAILY_REASON[type]));
    }
  }

  const compareMinutes = multi ? MINUTES.compare : 0;
  const specialMinutes = production ? MINUTES.production : 0;
  const used = sum(activities) + compareMinutes + specialMinutes;

  /*
   * O foco so entra se couber, e encolhe antes de sumir: num dia com revisao
   * nos dois idiomas ele cai para dois minutos, num dia de dez minutos ele sai.
   * O nucleo nunca cede a vez a ele -- e o nucleo que cumpre a promessa.
   */
  let highlight: string | null = null;
  const room = cap - used;
  if (!special && room >= MINUTES.focusMin) {
    const focus = pickFocus(languages);
    if (focus) {
      activities.push(
        block(focus.language.code, focus.type, Math.min(MINUTES.focus, room), focus.reason),
      );
      highlight = `${focus.language.name} em ${FOCUS_LABEL[focus.type] ?? focus.type}`;
    }
  }

  if (production) {
    activities.push({
      ...block(owner, 'production', MINUTES.production, 'Dizer a mesma coisa nos dois idiomas, sem alternativa na tela.'),
      pillar: Pillar.LIVE,
    });
  }

  if (multi) {
    activities.push(block(owner, 'compare', MINUTES.compare, DAILY_REASON.compare));
  }

  const base = 'A mesma frase nos dois idiomas, a regra de cada um e os conceitos do dia.';
  const rationale = production
    ? `${base} Hoje tem producao cruzada no lugar do foco.`
    : assessment
      ? `${base} Hoje tem a prova do mes no lugar do foco.`
      : highlight
        ? `${base} Foco do dia: ${highlight}.`
        : base;

  return { totalMinutes: sum(activities), rationale, activities };
}

/**
 * Cartoes de revisao por idioma num dia normal.
 *
 * Cabe em um minuto e nao deixa a revisao engolir o dia. Os vencidos que
 * sobram nao se perdem: continuam vencidos, os mais atrasados saem primeiro
 * amanha, e a pratica livre de revisao serve quantos o aluno quiser.
 */
export const REVIEW_CARDS = 6;

const FOCUS_LABEL: Record<string, string> = {
  listening: 'escuta',
  dictation: 'ditado',
  reading: 'leitura',
  speaking: 'fala',
  shadowing: 'shadowing',
  grammar: 'gramatica',
  morphology: 'casos',
  traps: 'armadilhas',
};

function block(languageCode: string, type: string, minutes: number, reason: string): PlannedActivity {
  return {
    languageCode,
    pillar: PILLAR_BY_TYPE[type] ?? Pillar.LEARN,
    type,
    plannedMinutes: minutes,
    reason,
  };
}

function sum(activities: PlannedActivity[]): number {
  return activities.reduce((total, a) => total + a.plannedMinutes, 0);
}

/**
 * O foco do dia: a competencia mais necessaria, entre TODOS os idiomas.
 *
 * Uma vaga so, disputada pelos dois idiomas. A penalidade de repeticao e o que
 * faz o foco rodar: competencia e idioma que acabaram de ser servidos caem na
 * fila, e ao longo da semana todas voltam.
 *
 * Idioma ainda antes da estrutura (alfabeto ou fundamentos) nao concorre:
 * escuta, leitura e fala pressupoem um idioma que o aluno ja tem por baixo, e o
 * ranqueamento por `100 - competencia` poria justamente esse idioma no topo.
 */
function pickFocus(
  languages: LanguageState[],
): (RankedType & { language: LanguageState }) | null {
  let best: (RankedType & { language: LanguageState }) | null = null;

  for (const language of languages) {
    if (language.needsAlphabet || language.needsFoundation) continue;
    const others = languages.filter((l) => l !== language);
    const [top] = rankTypes(language, others);
    if (top && (!best || top.score > best.score)) best = { ...top, language };
  }

  return best;
}

/** Por que cada bloco obrigatorio esta ali -- a sessao sempre se explica. */
const DAILY_REASON: Record<string, string> = {
  contrast:
    'A mesma frase nos dois idiomas, lado a lado. É aqui que você vê o que muda de um para o outro.',
  compare:
    'Diga a mesma coisa nos dois, de memória, e só depois confira. O contraste fecha o dia.',
  structure: 'Como este idioma monta a frase. Saber a palavra nao basta para dizer a frase.',
  alphabet: 'Ler as letras deste idioma. Sem isso, a palavra é só desenho.',
  foundation:
    'As primeiras peças da frase, do zero. Sem elas, toda aula depois soa como língua estrangeira sobre língua estrangeira.',
  vocabulary: 'Os conceitos de hoje, os mesmos que voce ve nos outros idiomas.',
  assessment:
    'Prova do mês: funções que você aprendeu há três semanas ou mais, sem dica e sem autoavaliação. É a única medida do app que não depende da sua opinião.',
};

interface RankedType {
  type: string;
  score: number;
  reason: string;
}

/**
 * Pontua as competencias que podem ser o foco do dia. Score maior = mais
 * necessario hoje. Tres forcas: fraqueza da competencia, erros recorrentes e
 * variedade.
 *
 * So concorrem os `FOCUS_TYPES`: o nucleo (estrutura, conceitos, moldura) ja
 * entrou por regra, e alfabeto e fundamentos sao escadas de uma licao por dia.
 */
function rankTypes(language: LanguageState, others: LanguageState[] = []): RankedType[] {
  const own = recentFocus(language);
  const elsewhere = others.map(recentFocus);
  const excluded = new Set<string>();
  /*
   * Morfologia so existe onde a lingua marca caso. Ingles e espanhol nao marcam,
   * e servir o bloco neles seria inventar assunto -- ainda por cima gastando a
   * vaga do foco.
   */
  if (!language.hasMorphology) excluded.add('morphology');

  /*
   * Armadilhas so entram com interferencia diagnosticada. O bloco e movido pela
   * EVIDENCIA, nao pela competencia: sem par confuso para desambiguar, ele
   * treinaria uma confusao que este aluno nao tem.
   *
   * Continua alcancavel pela pratica livre, onde o catalogo curado preenche a
   * rodada sozinho. O que a bandeira governa e a entrada AUTOMATICA.
   */
  if (language.interferenceErrors <= 0) excluded.add('traps');

  const candidates = (FOCUS_TYPES as readonly string[]).filter((type) => !excluded.has(type));

  const ranked = candidates.map<RankedType>((type) => {
    const skill = SKILL_BY_TYPE[type];
    const skillScore = language.skills[skill] ?? 0;

    // Competencia fraca pesa mais. 0 de nota => 100 de necessidade.
    let score = 100 - skillScore;
    const reasons: string[] = [];

    if (skillScore < 50) {
      reasons.push(`${skill} em ${Math.round(skillScore)}%`);
    }

    // Erros abertos que apontam para este tipo.
    const relatedErrors = Object.entries(language.errorCounts)
      .filter(
        ([category]) =>
          ERROR_TO_TYPE[category] === type || SECONDARY_ERROR_TO_TYPE[category] === type,
      )
      .reduce((sum, [, count]) => sum + count, 0);

    /*
     * A interferencia pontua o bloco de armadilhas direto, sem passar pelas
     * categorias: o que o move nao e "erro de artigo" nem "erro de ordem", e o
     * fato de OUTRO IDIOMA estar vazando -- categoria nenhuma captura isso, e e
     * justamente por isso que o campo de origem existe.
     */
    if (type === 'traps') {
      score += language.interferenceErrors * 10;
      reasons.push(
        `${language.interferenceErrors} ${
          language.interferenceErrors === 1 ? 'erro vindo' : 'erros vindos'
        } de outro idioma que voce estuda`,
      );
    }

    if (relatedErrors > 0) {
      score += relatedErrors * 8;
      reasons.push(`${relatedErrors} ${relatedErrors === 1 ? 'erro aberto' : 'erros abertos'} nesta area`);
    }

    /*
     * Penaliza o que ele acabou de fazer, para o foco rodar. A janela e de
     * dias, nao de blocos: o foco aparece uma vez por dia, entao a penalidade
     * precisa lembrar da semana para todas as competencias voltarem.
     */
    score -= recencyPenalty(own.indexOf(type));
    /*
     * A mesma competencia no OUTRO idioma pesa metade: ontem foi escuta em
     * ingles, hoje escuta em espanhol ainda e escuta -- melhor rodar a
     * competencia antes de rodar o idioma.
     */
    for (const list of elsewhere) score -= recencyPenalty(list.indexOf(type)) / 2;

    return {
      type,
      score,
      reason: reasons.length
        ? `${capitalize(reasons.join(' e '))}.`
        : 'Manutencao equilibrada da competencia.',
    };
  });

  return ranked.sort((a, b) => b.score - a.score);
}

/**
 * Quantos focos para tras a penalidade de repeticao lembra.
 *
 * Um foco por dia, entao isto e "uma semana e pouco": o bastante para as oito
 * competencias candidatas voltarem antes de alguma se repetir por inercia.
 */
const RECENT_WINDOW = 8;

/** Os focos recentes deste idioma, do mais novo ao mais antigo. */
function recentFocus(language: LanguageState): string[] {
  return language.recentTypes.filter((t) => (FOCUS_TYPES as readonly string[]).includes(t));
}

function recencyPenalty(index: number): number {
  return index === -1 ? 0 : Math.max(0, RECENT_WINDOW - index) * 6;
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
