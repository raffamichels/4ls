import { choiceAt, isSide } from './choices';
import { chapterAt, CHAPTERS } from './story';

/**
 * As lembrancas: o que o viajante guarda de cada fase, uma de cada cidade.
 *
 * Cada fase rende um par, o de Portland e o de Valencia, e cada objeto leva
 * escrita a frase do dia naquela lingua. E a mesma regra do postal (a mesma
 * coisa nos dois idiomas), agora como objeto de bolso. Fase com tres estrelas
 * guarda a versao dourada.
 *
 * Nenhuma lembranca usa imagem: sao papeis desenhados em CSS (bilhete, recibo,
 * porta-copos...), entao capitulo novo nao depende de arte nova.
 */

export type KeepsakeKind = 'tag' | 'ticket' | 'coaster' | 'receipt' | 'map' | 'bookmark' | 'photo' | 'note';

export interface KeepsakeDef {
  kind: KeepsakeKind;
  /** O que e, em portugues. */
  name: string;
  /** O que vem impresso no objeto: o lugar de onde ele veio. */
  mark: string;
}

type Pair = [en: KeepsakeDef, es: KeepsakeDef];

const k = (kind: KeepsakeKind, name: string, mark: string): KeepsakeDef => ({ kind, name, mark });

/** Um par por fase, na ordem dos capitulos de `story.ts`. */
const PAIRS: Pair[][] = [
  [
    [k('tag', 'Etiqueta de bagagem', 'PDX'), k('ticket', 'Bilhete de trem', 'Estación del Norte')],
    [k('coaster', 'Porta-copos do café', 'Alberta St.'), k('note', 'Guardanapo do bar', 'Ruzafa')],
    [k('map', 'Mapa de bolso', 'Pioneer Square'), k('map', 'Plano do centro', 'Ciutat Vella')],
    [k('receipt', 'Etiqueta de preço', 'Saturday Market'), k('receipt', 'Ticket do mercado', 'Mercado Central')],
    [k('ticket', 'Senha do food cart', 'Food carts'), k('receipt', 'Conta da arrocería', 'Arrocería')],
    [k('bookmark', 'Marcador de livro', 'Powell’s'), k('coaster', 'Porta-copos da horchatería', 'Alboraya')],
    [k('photo', 'Foto no mirante', 'Mount Tabor'), k('photo', 'Foto na praia', 'Malvarrosa')],
  ],
  [
    [k('note', 'Cartão da padaria', 'Open 6 am'), k('note', 'Aviso da porta', 'Cerrado 14–17 h')],
    [k('ticket', 'Passe do bonde', 'Streetcar'), k('ticket', 'Passe do ônibus', 'EMT València')],
    [k('photo', 'Foto na chuva', 'Liquid sunshine'), k('photo', 'Foto no sol', 'Trescientos días')],
    [k('receipt', 'Recibo das frutas', 'Farmers Market'), k('receipt', 'Recibo das laranjas', 'Frutas Paqui')],
    [k('map', 'Mapa da trilha', 'Forest Park'), k('note', 'Convite da paella', 'Domingo, 14 h')],
    [k('note', 'Página do diário', 'Yesterday'), k('note', 'Página do diário', 'Ayer')],
    [k('tag', 'Etiqueta da chave', 'Home'), k('tag', 'Etiqueta da chave', 'Casa')],
  ],
  [
    [k('photo', 'Foto do food cart', 'Best tacos'), k('photo', 'Foto da mesa', 'Domingo')],
    [k('ticket', 'Ingresso do show', 'Tonight 8 pm'), k('ticket', 'Entrada do baile', 'Esta noche')],
    [k('note', 'Número da Maya', 'Call me'), k('note', 'Número da Lucía', 'Llámame')],
    [k('coaster', 'Ficha da noite de jogos', 'Game night'), k('note', 'Convite do jantar', 'A las diez')],
    [k('ticket', 'Bilhete do ônibus', 'Line 14'), k('receipt', 'Conta do café', 'Sin prisa')],
    [k('bookmark', 'Marcador com recado', 'Good taste'), k('coaster', 'Porta-copos assinado', 'Con cariño')],
    [k('photo', 'Foto com os amigos', 'One of us'), k('photo', 'Foto com a avó', 'La abuela')],
  ],
  [
    [k('tag', 'Etiqueta da mochila', 'Lost & Found'), k('receipt', 'Ficha de achados', 'Objetos perdidos')],
    [k('receipt', 'Recibo da farmácia', 'Pharmacy'), k('receipt', 'Recibo da farmácia', 'Farmacia')],
    [k('map', 'Mapa rabiscado', 'This way'), k('note', 'Recado do vizinho', 'Por aquí')],
    [k('tag', 'Chave do quarto', 'Room 12'), k('tag', 'Chave do quarto', 'Habitación 12')],
    [k('ticket', 'Passagem trocada', 'Changed'), k('ticket', 'Bilhete trocado', 'Cambiado')],
    [k('photo', 'Foto da mochila', 'Found it'), k('photo', 'Foto na casa da avó', 'Apareció')],
    [k('bookmark', 'Marcador do guia', 'Chapter 4'), k('bookmark', 'Marcador do guia', 'Capítulo 4')],
  ],
];

export interface Keepsake extends KeepsakeDef {
  lang: 'en' | 'es';
  city: string;
  /** A frase da fase nesta lingua. */
  phrase: string;
}

/**
 * O par de lembrancas de uma fase, pela posicao na jornada.
 *
 * `choice` e o lado escolhido na historia daquela fase: a lembranca da cidade
 * escolhida vira o objeto da escolha.
 */
export function keepsakesAt(index: number, per: number, choice?: string | null): [Keepsake, Keepsake] {
  const chapter = Math.floor(index / per);
  const step = index % per;
  const story = chapterAt(chapter).fases[step];
  let [en, es] = PAIRS[chapter % CHAPTERS.length][step];
  const decided = choiceAt(index, per);
  if (decided && isSide(choice)) {
    if (choice === 'maya') en = decided.maya.keepsake;
    else es = decided.lucia.keepsake;
  }
  return [
    { ...en, lang: 'en', city: 'Portland', phrase: story.phrase.en },
    { ...es, lang: 'es', city: 'Valência', phrase: story.phrase.es },
  ];
}

/* ------------------------------------------------------------------ desenho */

const SHAPE: Record<KeepsakeKind, { box: string; tilt: string }> = {
  tag: { box: 'rounded-lg rounded-tl-[1.75rem] pt-6', tilt: '-rotate-2' },
  ticket: { box: 'rounded-md pr-9', tilt: 'rotate-1' },
  coaster: { box: 'aspect-square rounded-full justify-center text-center px-6 py-6', tilt: '-rotate-3' },
  receipt: { box: 'rounded-t-sm pb-5', tilt: 'rotate-1' },
  map: { box: 'rounded-sm', tilt: '-rotate-1' },
  bookmark: { box: 'rounded-t-md pb-6', tilt: 'rotate-2' },
  photo: { box: 'rounded-sm pb-4', tilt: '-rotate-2' },
  note: { box: 'rounded-sm', tilt: 'rotate-2' },
};

/**
 * Uma lembranca. `locked` mostra so o contorno: o que a fase ainda vai render.
 */
export function KeepsakeCard({
  item,
  gold = false,
  locked = false,
  className = '',
}: {
  item: Keepsake;
  gold?: boolean;
  locked?: boolean;
  className?: string;
}) {
  const shape = SHAPE[item.kind];
  const ink = item.lang === 'en' ? 'text-macaw-dark' : 'text-accent-dark';

  if (locked) {
    return (
      <div
        className={`flex min-h-[7.5rem] flex-col items-center justify-center border-2 border-dashed border-ink/35 px-3 py-3 text-center ${shape.box} ${shape.tilt} ${className}`}
      >
        <p className="font-hand text-3xl font-bold leading-none text-ink/35">?</p>
        <p className="mt-1 text-xs font-semibold text-hare">{item.city}</p>
      </div>
    );
  }

  const cut =
    item.kind === 'receipt'
      ? { clipPath: 'polygon(0 0,100% 0,100% calc(100% - 8px),92% 100%,84% calc(100% - 8px),76% 100%,68% calc(100% - 8px),60% 100%,52% calc(100% - 8px),44% 100%,36% calc(100% - 8px),28% 100%,20% calc(100% - 8px),12% 100%,4% calc(100% - 8px),0 100%)' }
      : item.kind === 'bookmark'
        ? { clipPath: 'polygon(0 0,100% 0,100% 100%,50% calc(100% - 14px),0 100%)' }
        : undefined;

  return (
    <div className={`${shape.tilt} ${className}`} title={item.name}>
      {/* O recorte de recibo e de marcador comeria a borda: quem recorta e a moldura de tinta. */}
      <div className={cut ? 'bg-ink p-0.5' : ''} style={cut}>
        <div
          className={`relative flex min-h-[7.5rem] flex-col px-3 py-3 ${cut ? '' : 'border-2 border-ink shadow-ink-sm'} ${
            item.kind === 'photo' ? 'bg-white' : gold ? 'bg-bee-soft' : 'bg-paper'
          } ${shape.box}`}
          style={cut}
        >
          {item.kind === 'tag' && (
            <span className="absolute left-2.5 top-2 h-2.5 w-2.5 rounded-full border-2 border-ink bg-snow" aria-hidden />
          )}
          {item.kind === 'ticket' && (
            <span className="absolute inset-y-2 right-7 border-l-2 border-dashed border-ink/40" aria-hidden />
          )}
          {item.kind === 'map' && (
            <>
              <span className="absolute inset-y-0 left-1/3 border-l border-dashed border-ink/25" aria-hidden />
              <span className="absolute inset-y-0 left-2/3 border-l border-dashed border-ink/25" aria-hidden />
            </>
          )}

          <p className={`text-[10px] font-extrabold uppercase tracking-[0.08em] ${ink} ${gold ? 'pr-5' : ''}`}>{item.mark}</p>
          {item.kind === 'photo' ? (
            <p
              lang={item.lang}
              className={`mt-1 flex flex-1 items-center rounded-sm px-2 py-2 font-hand text-[1.3rem] font-bold leading-[1.05] text-white ${
                item.lang === 'en' ? 'bg-macaw' : 'bg-accent'
              }`}
            >
              {item.phrase}
            </p>
          ) : (
            <p lang={item.lang} className="mt-1 font-hand text-[1.3rem] font-bold leading-[1.05] text-eel">
              {item.phrase}
            </p>
          )}
          <p className={`pt-1.5 text-[11px] font-semibold leading-tight text-wolf ${item.kind === 'coaster' ? '' : 'mt-auto'}`}>{item.name}</p>

          {gold && (
            <svg viewBox="0 0 24 24" className="absolute right-1.5 top-1.5 h-5 w-5 rotate-12" role="img" aria-label="Versão dourada">
              <path fill="#F9C22E" stroke="#1B2A49" strokeWidth="1.5" strokeLinejoin="round" d="M12 2.6l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.5l-5.9 3.1 1.2-6.5L2.5 9.5l6.6-.9z" />
            </svg>
          )}
        </div>
      </div>
    </div>
  );
}
