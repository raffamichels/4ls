import { CHAPTERS, Line } from './story';

/**
 * As escolhas da historia.
 *
 * Em algumas fases o viajante decide alguma coisa, e a decisao e sempre entre o
 * jeito da Maya e o jeito da Lucia: e a aposta das duas em miniatura. A escolha
 * muda duas coisas: a lembranca daquela fase (a da cidade escolhida vira outro
 * objeto) e a abertura da fase seguinte, em que quem ganhou comemora e a outra
 * reclama.
 *
 * A escolha nao mexe no conteudo de estudo: as duas cidades continuam ensinando
 * a mesma coisa todo dia, qualquer que seja o lado escolhido.
 */

export type Side = 'maya' | 'lucia';

export interface ChoiceOption {
  /** O que o viajante faz, em portugues. */
  label: string;
  /** A lembranca que troca de lugar com a normal daquela cidade. */
  keepsake: { kind: 'tag' | 'ticket' | 'coaster' | 'receipt' | 'map' | 'bookmark' | 'photo' | 'note'; name: string; mark: string };
  /** O que as duas dizem na abertura da fase seguinte. */
  reaction: Line[];
}

export interface Choice {
  prompt: string;
  maya: ChoiceOption;
  lucia: ChoiceOption;
}

const m = (text: string, pt: string): Line => ({ who: 'maya', text, pt });
const l = (text: string, pt: string): Line => ({ who: 'lucia', text, pt });

/** Por capitulo e fase (`capitulo-fase`, a partir de 0). */
const CHOICES: Record<string, Choice> = {
  '0-2': {
    prompt: 'Você se perdeu no centro. O que você faz?',
    maya: {
      label: 'Seguir as bicicletas',
      keepsake: { kind: 'photo', name: 'Foto das bicicletas', mark: 'Follow the bikes' },
      reaction: [
        m('You followed the bikes! I told you.', 'Você seguiu as bicicletas! Eu avisei.'),
        l('Vale, pero preguntando se conoce gente.', 'Tá, mas perguntando a gente conhece pessoas.'),
      ],
    },
    lucia: {
      label: 'Perguntar a alguém',
      keepsake: { kind: 'note', name: 'Caminho anotado por um vizinho', mark: 'Todo recto' },
      reaction: [
        l('¡Preguntaste! Así se hace.', 'Você perguntou! É assim que se faz.'),
        m('Fine. The bikes were faster.', 'Tá bom. As bicicletas eram mais rápidas.'),
      ],
    },
  },
  '0-4': {
    prompt: 'Hora do almoço. O que você escolhe?',
    maya: {
      label: 'Um food cart, comendo em pé',
      keepsake: { kind: 'receipt', name: 'Recibo do food cart', mark: 'Cart no. 7' },
      reaction: [
        m('Food cart! Good choice.', 'Food cart! Boa escolha.'),
        l('Comer de pie no es comer.', 'Comer em pé não é comer.'),
      ],
    },
    lucia: {
      label: 'Paella, sentado e sem pressa',
      keepsake: { kind: 'photo', name: 'Foto da paella', mark: 'Sin chorizo' },
      reaction: [
        l('¡Paella! Sabía que tenías buen gusto.', 'Paella! Eu sabia que você tinha bom gosto.'),
        m('Two hours for lunch? Really?', 'Duas horas de almoço? Sério?'),
      ],
    },
  },
  '1-2': {
    prompt: 'O céu fechou. O que você faz?',
    maya: {
      label: 'Sair na chuva mesmo assim',
      keepsake: { kind: 'photo', name: 'Foto encharcada', mark: 'Liquid sunshine' },
      reaction: [
        m('You walked in the rain! You are one of us.', 'Você andou na chuva! Você é dos nossos.'),
        l('Qué locura. Te vas a resfriar.', 'Que loucura. Você vai se resfriar.'),
      ],
    },
    lucia: {
      label: 'Esperar o sol num café',
      keepsake: { kind: 'coaster', name: 'Porta-copos do café da espera', mark: 'Con calma' },
      reaction: [
        l('Esperar con un café. Muy de aquí.', 'Esperar com um café. Bem daqui.'),
        m('It was just a little rain.', 'Era só uma chuvinha.'),
      ],
    },
  },
  '1-4': {
    prompt: 'Dois convites para o fim de semana. Qual você aceita primeiro?',
    maya: {
      label: 'A trilha de sábado',
      keepsake: { kind: 'map', name: 'Mapa da trilha, marcado', mark: 'Trail 5' },
      reaction: [
        m('Hiking boots on. I knew it.', 'Botas de trilha no pé. Eu sabia.'),
        l('El domingo no te escapas.', 'No domingo você não escapa.'),
      ],
    },
    lucia: {
      label: 'A paella de domingo',
      keepsake: { kind: 'note', name: 'Receita da avó', mark: 'Receta' },
      reaction: [
        l('Mi abuela ya ha puesto tu plato.', 'Minha avó já pôs o seu prato.'),
        m('The forest will wait. I guess.', 'A floresta espera. Eu acho.'),
      ],
    },
  },
  '2-1': {
    prompt: 'Noite livre. Aonde você vai?',
    maya: {
      label: 'Ao show que a Maya indicou',
      keepsake: { kind: 'ticket', name: 'Ingresso carimbado', mark: 'Doors 8 pm' },
      reaction: [
        m('Great show, right? Told you.', 'Baita show, né? Eu falei.'),
        l('Y yo bailando sola.', 'E eu dançando sozinha.'),
      ],
    },
    lucia: {
      label: 'Ao baile da praça',
      keepsake: { kind: 'photo', name: 'Foto do baile', mark: 'Plaza del Carmen' },
      reaction: [
        l('¡Bailaste! Mal, pero bailaste.', 'Você dançou! Mal, mas dançou.'),
        m('You missed a great band.', 'Você perdeu uma banda ótima.'),
      ],
    },
  },
  '2-5': {
    prompt: 'As duas querem o seu voto. A quem você dá razão hoje?',
    maya: {
      label: 'À Maya',
      keepsake: { kind: 'coaster', name: 'Porta-copos da vitória', mark: 'Portland 1–0' },
      reaction: [
        m('Ha! One point for Portland.', 'Ha! Um ponto para Portland.'),
        l('Mañana cambias de idea.', 'Amanhã você muda de ideia.'),
      ],
    },
    lucia: {
      label: 'À Lucía',
      keepsake: { kind: 'coaster', name: 'Porta-copos da vitória', mark: 'Valencia 1–0' },
      reaction: [
        l('¡Toma! Punto para Valencia.', 'Toma! Ponto para Valência.'),
        m('I will remember this.', 'Vou me lembrar disso.'),
      ],
    },
  },
  '3-0': {
    prompt: 'A mochila sumiu. Por onde você começa?',
    maya: {
      label: 'Refazer o caminho de ontem',
      keepsake: { kind: 'map', name: 'Mapa com o caminho de ontem', mark: 'Step by step' },
      reaction: [
        m('Step by step. Smart.', 'Passo a passo. Esperto.'),
        l('Preguntando habrías tardado menos.', 'Perguntando você teria demorado menos.'),
      ],
    },
    lucia: {
      label: 'Perguntar em todos os bares',
      keepsake: { kind: 'note', name: 'Lista de bares visitados', mark: 'Nada, nada, nada' },
      reaction: [
        l('Ya te conoce medio barrio.', 'Metade do bairro já te conhece.'),
        m('And still no backpack.', 'E nada da mochila ainda.'),
      ],
    },
  },
  '3-4': {
    prompt: 'Você pode ficar mais um dia. Onde?',
    maya: {
      label: 'Em Portland',
      keepsake: { kind: 'ticket', name: 'Passagem remarcada', mark: 'One more day' },
      reaction: [
        m('One more day here. Best decision.', 'Mais um dia aqui. Melhor decisão.'),
        l('Vale. Pero el próximo es mío.', 'Tá. Mas o próximo é meu.'),
      ],
    },
    lucia: {
      label: 'Em Valência',
      keepsake: { kind: 'ticket', name: 'Bilhete remarcado', mark: 'Un día más' },
      reaction: [
        l('Un día más aquí. Lo sabía.', 'Mais um dia aqui. Eu sabia.'),
        m('Okay. But the next one is mine.', 'Ok. Mas o próximo é meu.'),
      ],
    },
  },
};

/** A escolha de uma fase, pela posicao na jornada; null se a fase nao tem. */
export function choiceAt(index: number, per: number): Choice | null {
  const chapter = Math.floor(index / per) % CHAPTERS.length;
  return CHOICES[`${chapter}-${index % per}`] ?? null;
}

export function isSide(value: string | null | undefined): value is Side {
  return value === 'maya' || value === 'lucia';
}
