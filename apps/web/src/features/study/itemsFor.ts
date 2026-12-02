/**
 * Quantos itens um bloco serve, a partir dos minutos planejados para ele.
 *
 * A sessao do dia tem teto de 15 minutos (ver `SESSION_MAX_MINUTES` na API), e
 * cada bloco dela e curto: 1 minuto de revisao, 2 de estrutura. O mesmo bloco
 * aberto pela pratica livre ganha 5 minutos ou mais. Derivar o numero de itens
 * dos minutos e o que deixa os dois casos certos sem um flag de "modo": o bloco
 * do dia fica curto, a pratica livre continua servindo a licao inteira.
 *
 * O que encolhe e a QUANTIDADE, nunca o item. Cada drill, card e frase continua
 * igual ao de antes -- a profundidade do exercicio nao depende do tempo do dia.
 */
export function itemsFor(minutes: number, rule: ItemRule): number {
  return Math.min(rule.max, Math.max(rule.min, Math.round(minutes * rule.perMinute)));
}

export interface ItemRule {
  perMinute: number;
  min: number;
  max: number;
}

/** Ritmo medido de cada tipo de bloco: quantos itens cabem num minuto real. */
export const ITEM_RULES = {
  /** Card de revisao: ver, lembrar, conferir, dar nota. ~10s. */
  review: { perMinute: 6, min: 5, max: 15 },
  /** Conceito novo: apresentacao + pergunta nos dois idiomas. ~40s. */
  vocabulary: { perMinute: 1.5, min: 3, max: 5 },
  /** Frase para montar a partir das pecas embaralhadas. ~40s. */
  structure: { perMinute: 1.5, min: 3, max: 12 },
  /** Frase ouvida e escrita, ou exercicio corrigido. ~40s. */
  exercise: { perMinute: 1.5, min: 3, max: 5 },
} as const satisfies Record<string, ItemRule>;
