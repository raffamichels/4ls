import { describe, expect, it } from 'vitest';
import { readFaithfully } from './openrouter-speech.provider';

describe('o modelo de voz leu o texto pedido?', () => {
  it('aceita a leitura fiel, mesmo com pontuacao, acento e maiuscula diferentes', () => {
    expect(readFaithfully('¿De dónde eres?', 'De donde eres')).toBe(true);
    expect(readFaithfully('Hi! Are you the writer?', 'Hi, are you the writer?')).toBe(true);
    expect(readFaithfully('puente', 'Puente.')).toBe(true);
  });

  it('aceita numero dito por extenso e contracao desfeita', () => {
    expect(readFaithfully('I have 2 suitcases with me.', 'I have two suitcases with me.')).toBe(true);
    expect(readFaithfully("I don't understand this word.", 'I do not understand this word.')).toBe(true);
  });

  it('recusa a resposta a uma pergunta, mesmo do mesmo tamanho', () => {
    expect(readFaithfully('Hi! Are you the writer?', 'Yes, I am. Nice to meet you!')).toBe(false);
    expect(readFaithfully('What is your name?', 'My name is Emma.')).toBe(false);
  });

  it('recusa a recusa e o comentario em volta da leitura', () => {
    expect(readFaithfully('puente', 'Lo siento, no puedo responder a eso.')).toBe(false);
    expect(
      readFaithfully('El niño corre.', 'Entendido. Voy a repetir exactamente. El niño corre.'),
    ).toBe(false);
  });

  it('sem transcricao nao ha o que julgar', () => {
    expect(readFaithfully('Good morning.', '')).toBe(true);
  });
});
