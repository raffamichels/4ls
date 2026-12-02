import { describe, expect, it } from 'vitest';
import {
  ACTIVE_LANGUAGES,
  CONTRAST_TOPICS,
  Lang,
  STUDY_LANGUAGES,
  supportFor,
  topicsFor,
} from './contrast-catalog';

const ALL: Lang[] = ['pt', 'en', 'es', 'de', 'ru'];

describe('catalogo de contrastes', () => {
  it('nao repete id', () => {
    const ids = CONTRAST_TOPICS.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('particiona os cinco idiomas em groups, sem sobra nem repeticao', () => {
    // `groups` e a fonte de verdade de quem ajuda e quem contrasta. Um idioma
    // faltando ali faria supportFor devolver a resposta errada em silencio.
    for (const topic of CONTRAST_TOPICS) {
      const flat = topic.groups.flat();
      expect(new Set(flat).size, `${topic.id}: idioma repetido entre grupos`).toBe(flat.length);
      expect([...flat].sort(), `${topic.id}: groups nao cobre os 5 idiomas`).toEqual([...ALL].sort());
    }
  });

  it('descreve o comportamento dos cinco idiomas', () => {
    for (const topic of CONTRAST_TOPICS) {
      for (const lang of ALL) {
        expect(topic.behavior[lang]?.length, `${topic.id}/${lang}`).toBeGreaterThan(0);
      }
    }
  });

  it('so tem idiomas de estudo como alvo', () => {
    for (const topic of CONTRAST_TOPICS) {
      expect(topic.targets.length, `${topic.id} sem alvo`).toBeGreaterThan(0);
      for (const target of topic.targets) {
        expect(STUDY_LANGUAGES, `${topic.id}: alvo ${target}`).toContain(target);
      }
    }
  });

  it('preenche os exemplos nos cinco idiomas', () => {
    for (const topic of CONTRAST_TOPICS) {
      expect(topic.examples.length, `${topic.id} sem exemplo`).toBeGreaterThan(0);
      for (const example of topic.examples) {
        for (const lang of ALL) {
          expect(example[lang]?.length, `${topic.id}: exemplo sem ${lang}`).toBeGreaterThan(0);
        }
      }
    }
  });
});

describe('supportFor', () => {
  it('prefere um idioma de estudo ao portugues como aliado', () => {
    // Verbos separaveis: alemao e ingles no mesmo grupo. Estudando alemao, o
    // ingles tem de ser o aliado -- e o ponto do modulo inteiro.
    const topic = CONTRAST_TOPICS.find((t) => t.id === 'separable-verbs')!;
    expect(supportFor(topic, 'de').ally).toBe('en');
  });

  it('cai no portugues quando nenhum idioma ativo confirma a intuicao', () => {
    // Artigos: portugues, espanhol e alemao usam artigo; o ingles nao. O
    // alemao saiu do estudo, entao o portugues vem antes dele: idioma
    // aposentado nao e aliado enquanto a lingua materna servir.
    const topic = CONTRAST_TOPICS.find((t) => t.id === 'articles-usage')!;
    expect(supportFor(topic, 'es').ally).toBe('pt');
    expect(supportFor(topic, 'es').contrast).toBe('en');
  });

  it('nunca usa alemao ou russo como apoio de um idioma ativo', () => {
    // Os dois estao fora do estudo. Antes um idioma aposentado voltava como
    // contraste quando nenhum ativo servia, e o aluno lia "o russo faz
    // diferente" sem estudar russo.
    for (const topic of CONTRAST_TOPICS) {
      for (const target of topic.targets.filter((t) => ACTIVE_LANGUAGES.includes(t))) {
        const { ally, contrast } = supportFor(topic, target);
        expect([null, 'en', 'es', 'pt'], `${topic.id}/${target} aliado`).toContain(ally);
        expect([null, 'en', 'es', 'pt'], `${topic.id}/${target} contraste`).toContain(contrast);
      }
    }
  });

  it('o texto mostrado a quem estuda ingles ou espanhol nao fala de alemao nem de russo', () => {
    // As notas, a ponte e a armadilha sao compartilhadas entre os alvos do
    // topico. Se o topico serve ingles ou espanhol, nenhuma delas pode
    // comparar com um idioma que o aluno nao estuda.
    const foreign = /alem[aã]|russ[oa]|german/i;
    for (const topic of CONTRAST_TOPICS) {
      if (!topic.targets.some((t) => ACTIVE_LANGUAGES.includes(t))) continue;
      const texts = [
        topic.title,
        topic.question,
        topic.bridge ?? '',
        topic.trap?.why ?? '',
        ...topic.examples.map((e) => e.note ?? ''),
      ];
      for (const text of texts) {
        expect(text, topic.id).not.toMatch(foreign);
      }
    }
  });

  it('devolve aliado nulo quando o alvo esta sozinho no grupo', () => {
    // Ser/estar: portugues e espanhol usam dois verbos, ingles e alemao um, e o
    // russo nenhum. O russo fica sozinho, e forcar um aliado ali seria mentir --
    // o topico usa o campo `bridge` para explicar a analogia parcial.
    const topic = CONTRAST_TOPICS.find((t) => t.id === 'ser-estar')!;
    const support = supportFor(topic, 'ru');
    expect(support.ally).toBeNull();
    expect(support.contrast).toBe('en');
    expect(topic.bridge, 'topico sem aliado precisa de bridge').toBeTruthy();
  });

  it('o alemao fica sem aliado nos casos e se apoia no bridge', () => {
    // O aliado natural do alemao aqui era o russo, que saiu. O topico continua
    // de pe pelo `bridge`: o portugues e o ingles ja tem caso nos pronomes.
    const topic = CONTRAST_TOPICS.find((t) => t.id === 'cases')!;
    expect(supportFor(topic, 'de').ally).toBeNull();
    expect(supportFor(topic, 'de').contrast).toBe('en');
    expect(topic.bridge).toBeTruthy();
  });

  it('nunca aponta o proprio alvo como apoio', () => {
    for (const topic of CONTRAST_TOPICS) {
      for (const target of topic.targets) {
        const { ally, contrast } = supportFor(topic, target);
        expect(ally, `${topic.id}/${target}`).not.toBe(target);
        expect(contrast, `${topic.id}/${target}`).not.toBe(target);
      }
    }
  });

  it('sempre encontra um contraste, que e o que da a licao', () => {
    for (const topic of CONTRAST_TOPICS) {
      for (const target of topic.targets) {
        expect(supportFor(topic, target).contrast, `${topic.id}/${target}`).not.toBeNull();
      }
    }
  });

  it('todo topico sem aliado explica a analogia por outro caminho', () => {
    for (const topic of CONTRAST_TOPICS) {
      for (const target of topic.targets) {
        if (supportFor(topic, target).ally === null) {
          expect(topic.bridge, `${topic.id}/${target} sem aliado e sem bridge`).toBeTruthy();
        }
      }
    }
  });
});

describe('topicsFor', () => {
  it('da conteudo para os quatro idiomas de estudo', () => {
    for (const lang of STUDY_LANGUAGES) {
      expect(topicsFor(lang).length, `${lang} sem topicos`).toBeGreaterThan(0);
    }
  });

  it('nao devolve topico que nao declara o alvo', () => {
    expect(topicsFor('es').map((t) => t.id)).not.toContain('cases');
  });
});
