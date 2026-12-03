import { describe, expect, it } from 'vitest';
import { findCanDo } from '../cando/can-do.catalog';
import { FASES_PER_CHAPTER } from './journey';
import { publicScene, sceneAt, sceneBrief, sceneBriefShared, SCENES } from './syllabus';

describe('curriculo da historia', () => {
  it('toda cena ensina uma can-do que existe no catalogo', () => {
    for (const scene of SCENES) {
      expect(findCanDo(scene.canDoId), `${scene.key} -> ${scene.canDoId}`).toBeTruthy();
    }
  });

  it('cada capitulo escrito tem as sete fases, em ordem e sem chave repetida', () => {
    const chapters = new Set(SCENES.map((s) => s.chapter));
    for (const chapter of chapters) {
      const steps = SCENES.filter((s) => s.chapter === chapter).map((s) => s.step);
      expect(steps).toEqual(Array.from({ length: FASES_PER_CHAPTER }, (_, i) => i));
    }
    expect(new Set(SCENES.map((s) => s.key)).size).toBe(SCENES.length);
  });

  it('cada palavra existe nos dois idiomas, com exemplo e traducao', () => {
    for (const scene of SCENES) {
      expect(scene.words.length).toBeGreaterThanOrEqual(3);
      for (const word of scene.words) {
        for (const side of [word.en, word.es]) {
          expect(side.term.trim()).not.toBe('');
          expect(side.example.trim()).not.toBe('');
          expect(side.translation.trim()).not.toBe('');
        }
        // O exemplo dos dois idiomas diz a mesma coisa: a traducao e uma so.
        expect(word.en.translation).toBe(word.es.translation);
      }
    }
  });

  it('toda cena tem a sua leitura, sem citar cidade nem o nome da guia', () => {
    for (const scene of SCENES) {
      expect(scene.reading.title.trim()).not.toBe('');
      expect(scene.reading.premise.length).toBeGreaterThan(80);
      // A mesma historia e lida nos dois idiomas: ela nao pode pertencer a uma cidade.
      expect(scene.reading.premise).not.toMatch(/Portland|Val[eê]ncia|Maya|Luc[ií]a/);
    }
  });

  it('nenhuma palavra se repete entre as cenas', () => {
    const terms = SCENES.flatMap((s) => s.words.map((w) => w.en.term));
    expect(new Set(terms).size).toBe(terms.length);
  });

  it('a fase da jornada acha a cena, e fase sem cena escrita devolve null', () => {
    expect(sceneAt(0)?.key).toBe('c1f1');
    expect(sceneAt(6)?.key).toBe('c1f7');
    expect(sceneAt(SCENES.length + 700)).toBeNull();
  });

  it('o prompt de um idioma fala da guia e da cidade daquele idioma', () => {
    const scene = sceneAt(1)!;
    expect(sceneBrief(scene, 'en')).toContain('Maya');
    expect(sceneBrief(scene, 'en')).toContain('Portland');
    expect(sceneBrief(scene, 'es')).toContain('Lucía');
    expect(sceneBrief(scene, 'de')).toBeNull();
    expect(sceneBriefShared(scene)).toContain(scene.shared);
  });

  it('a tela nao recebe as palavras da cena, so o cenario', () => {
    expect(publicScene(sceneAt(0)!)).not.toHaveProperty('words');
  });
});
