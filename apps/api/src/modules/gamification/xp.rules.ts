/**
 * Tabela de XP do produto: o peso de cada bloco, pelo esforco que ele custa.
 *
 * O peso e so o ponto de partida. O XP de verdade sai de `xpForEffort`, que
 * multiplica o peso pelo desempenho -- e paga zero por bloco pulado.
 */
export const XP_BY_ACTIVITY: Record<string, number> = {
  review: 10,
  listening: 10,
  reading: 10,
  vocabulary: 15,
  // Montar frase custa mais esforco que reconhecer palavra, e e o bloco que o
  // aluno tende a pular: o XP acompanha o esforco real.
  structure: 20,
  // Sem ler as letras nada do resto acontece: o bloco vale o mesmo que montar
  // frase, senao o aluno o trataria como aquecimento.
  alphabet: 20,
  // Mesma faixa: montar a primeira frase custa tanto quanto ler a primeira
  // palavra, e e o degrau que decide se o idioma continua ou nao.
  foundation: 20,
  // Ver os quatro idiomas lado a lado e leitura guiada: vale como vocabulario.
  contrast: 15,
  // Produzir a mesma frase nos quatro de memoria e quase a producao quadrupla,
  // so que mais curta -- e continua sendo o bloco que mais custa ao aluno.
  compare: 30,
  grammar: 15,
  // Produzir a terminacao certa e mais duro que reconhecer a regra, e e o bloco
  // que o aluno mais quer pular -- o XP acompanha o esforco real.
  morphology: 20,
  // Curto, mas e o bloco que fecha erros abertos -- vale como gramatica.
  traps: 15,
  // Ditado exige ouvir e escrever: pesa mais que escuta pura (10).
  dictation: 15,
  lesson: 15,
  writing: 20,
  speaking: 25,
  // Falar em voz alta imitando o ritmo custa quase o mesmo que a fala livre, e
  // e o bloco que mais gente pula por vergonha -- o XP reconhece ter encarado.
  shadowing: 20,
  // O bloco mais duro do produto: escrever a mesma frase em quatro idiomas,
  // sem nenhuma alternativa na tela. O XP reconhece isso.
  production: 40,
  tutor: 50,
  // A prova mensal. Vale mais que um bloco de treino e menos que o tutor: ela
  // e curta, mas e a unica que cobra material de tres semanas atras sem dica
  // nenhuma -- e o aluno pode sair dela com uma nota ruim, entao o XP precisa
  // compensar ter encarado.
  assessment: 35,
  // O chefe de fase. O maior XP do produto, e ele nao paga o acerto -- paga
  // ter encarado: o exame pode terminar em derrota, e um bloco que so recompensa
  // quem vence ensina a nao tentar.
  promotion: 60,
  // A prova do capitulo: curta, mas cobra a semana inteira e rende o visto.
  boss: 40,
  // Revanche: poucos itens, todos ja errados uma vez.
  revanche: 15,
  // A volta a uma fase antiga: do tamanho da revanche.
  revisit: 15,
};

export const SESSION_COMPLETION_XP = 25;

export function xpForActivity(type: string): number {
  return XP_BY_ACTIVITY[type] ?? 10;
}

/**
 * XP de um bloco concluido, pelo esforco: peso do bloco x desempenho.
 *
 * Antes o XP era fixo por tipo e pago ate para bloco pulado -- media presenca,
 * e presenca e justamente o que nao faz ninguem se esforcar. Agora:
 *
 * - Pulado (sem nota) vale ZERO. Pular continua livre; so nao rende.
 * - Feito vale de 0,5x a 1,5x o peso, linear na nota. O piso de metade e de
 *   proposito: errar tudo tentando de verdade ainda vale mais que pular, senao
 *   o bloco dificil vira o bloco que se pula.
 */
export function xpForEffort(type: string, score: number | null | undefined): number {
  if (typeof score !== 'number' || Number.isNaN(score)) return 0;
  const performance = Math.min(100, Math.max(0, score)) / 100;
  return Math.round(xpForActivity(type) * (0.5 + performance));
}

/**
 * XP de uma conversa ao vivo: pelo que o aluno FALOU, nao pelo tempo de tela.
 *
 * Uma palavra dita vale mais que um minuto ouvindo: conversa em que so a
 * persona fala nao rende quase nada. Tem teto para uma conversa longa nao
 * valer uma semana de sessoes.
 */
export const LIVE_WORDS_PER_XP = 4;
export const LIVE_MAX_XP = 120;

export function xpForLiveConversation(userWords: number): number {
  if (userWords <= 0) return 0;
  return Math.min(LIVE_MAX_XP, Math.round(userWords / LIVE_WORDS_PER_XP));
}
