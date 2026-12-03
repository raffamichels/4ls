import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AudioButton } from '../../components/AudioButton';
import { api } from '../../services/api';
import { choiceAt, isSide } from './choices';
import { formatDay } from './journey';
import { Stars } from './Postcard';
import { RevisitButton, useRevisit } from './store';
import { chapterAt } from './story';

interface DiaryWord {
  gloss: string;
  pt: string;
  en: { term: string; example: string };
  es: { term: string; example: string };
}

interface DiaryPageData {
  index: number;
  chapter: number;
  step: number;
  dayKey: string;
  stars: 1 | 2 | 3;
  score: number;
  winner: 'en' | 'es' | 'tie' | null;
  choice: string | null;
  revisited: boolean;
  canRevisit: boolean;
  scene: {
    key: string;
    title: string;
    shared: string;
    en: { city: string; place: string };
    es: { city: string; place: string };
    words: DiaryWord[];
  } | null;
  misses: Array<{ q: string; a: string; lang: string }>;
}

const PER = 7;

/**
 * O diario de viagem: uma pagina por fase, escrita sozinha.
 *
 * Cada pagina guarda o que aquele dia ensinou, com as duas cidades lado a
 * lado: a frase do postal, as frases da cena e o que escapou. Serve de
 * revisao (tudo tem audio) e de registro do que o viajante ja sabe dizer. A
 * pagina mais nova abre sozinha; as outras ficam fechadas, com a data.
 */
export function DiaryPage() {
  const { data, isLoading, isError } = useQuery<{ pages: DiaryPageData[] }>({
    queryKey: ['game', 'diary'],
    queryFn: async () => (await api.get('/game/diary')).data,
  });
  const revisit = useRevisit();
  const [open, setOpen] = useState<number | null>(null);

  const pages = data?.pages ?? [];
  const current = open ?? pages[0]?.index ?? null;
  const sentences = pages.reduce((sum, p) => sum + 2 + (p.scene?.words.length ?? 0) * 2, 0);

  return (
    <div className="space-y-6">
      <section className="-mx-4 -mt-[calc(env(safe-area-inset-top)+1.5rem)] bg-ink px-4 pb-5 pt-[calc(env(safe-area-inset-top)+1rem)] sm:mx-0 sm:mt-0 sm:rounded-lg">
        <Link to="/" className="press -ml-1 inline-flex items-center gap-1 text-sm font-bold text-latte">
          <svg viewBox="0 0 24 24" className="h-4 w-4 rotate-180" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M9 5l7 7-7 7" />
          </svg>
          Mapa
        </Link>
        <p className="mt-2 font-hand text-2xl font-bold leading-none text-honey">o que você já sabe dizer</p>
        <h1 className="font-display text-[2.4rem] font-extrabold leading-none tracking-[-0.02em] text-white">Diário de viagem</h1>
        {pages.length > 0 && (
          <p className="mt-3 text-sm text-latte">
            {pages.length === 1 ? '1 página' : `${pages.length} páginas`}, {sentences} frases nas duas línguas.
          </p>
        )}
      </section>

      {isError && <p className="card text-sm text-wolf">O diário não abriu agora. Volte ao mapa e tente de novo.</p>}
      {isLoading && <div className="h-[50vh] animate-pulse rounded-lg bg-ink/10" />}

      {!isLoading && !isError && pages.length === 0 && (
        <div className="card space-y-1">
          <p className="font-hand text-2xl font-bold leading-none text-accent-dark">página em branco</p>
          <p className="text-sm leading-relaxed text-wolf">
            A primeira página se escreve quando você terminar a primeira fase. Cada dia jogado vira uma página aqui.
          </p>
        </div>
      )}

      {pages.map((page) =>
        page.index === current ? (
          <OpenPage key={page.index} page={page} revisit={revisit} />
        ) : (
          <button
            key={page.index}
            type="button"
            onClick={() => setOpen(page.index)}
            className="press flex w-full items-center gap-3 rounded-lg border-2 border-ink bg-paper px-3 py-2.5 text-left shadow-ink-sm"
          >
            <span className="shrink-0 whitespace-nowrap font-hand text-xl font-bold leading-none text-accent-dark">{formatDay(page.dayKey)}</span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-display text-base font-extrabold leading-tight text-eel">
                {page.index + 1}. {titleOf(page)}
              </span>
              <span className="block truncate text-xs text-wolf">
                {page.scene ? `${page.scene.en.place} e ${page.scene.es.place}` : chapterAt(page.chapter).title}
              </span>
            </span>
            <Stars count={page.stars} size="h-4 w-4" />
          </button>
        ),
      )}
    </div>
  );
}

function titleOf(page: DiaryPageData): string {
  return page.scene?.title ?? chapterAt(page.chapter).fases[page.step].title;
}

function OpenPage({ page, revisit }: { page: DiaryPageData; revisit: ReturnType<typeof useRevisit> }) {
  const story = chapterAt(page.chapter).fases[page.step];
  const decision = choiceAt(page.index, PER);
  const gold = page.stars === 3 || page.revisited;
  const [noArt, setNoArt] = useState(false);

  return (
    <article className="overflow-hidden rounded-lg border-2 border-ink bg-paper shadow-ink">
      {/* As duas cidades daquele dia, lado a lado. */}
      {page.scene && !noArt && (
        <div className="flex h-28 border-b-2 border-ink">
          {(['en', 'es'] as const).map((code) => (
            <img
              key={code}
              src={`/game/scenes/${page.scene!.key}-${code}.webp`}
              alt=""
              draggable={false}
              onError={() => setNoArt(true)}
              className={`h-full min-w-0 flex-1 object-cover ${code === 'es' ? 'border-l-2 border-ink' : ''}`}
            />
          ))}
        </div>
      )}

      <div className="space-y-4 px-4 py-4">
        <header>
          <div className="flex items-baseline justify-between gap-3">
            <p className="font-hand text-2xl font-bold leading-none text-accent-dark">{formatDay(page.dayKey)}</p>
            <Stars count={page.stars} size="h-5 w-5" />
          </div>
          <h2 className="mt-1 font-display text-[1.75rem] font-extrabold leading-[1.05] tracking-[-0.02em] text-eel">
            {page.index + 1}. {titleOf(page)}
          </h2>
          {page.scene && <p className="mt-1 text-[13px] leading-snug text-wolf">{page.scene.shared}</p>}
        </header>

        {/* A frase do postal: a mesma ideia nas duas linguas. */}
        <section className="space-y-1.5">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-wolf">a frase do dia</p>
          <Pair pt={story.phrase.pt} en={story.phrase.en} es={story.phrase.es} big />
        </section>

        {page.scene && page.scene.words.length > 0 && (
          <section className="space-y-1.5">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-wolf">
              {page.scene.en.place} e {page.scene.es.place}
            </p>
            <div className="divide-y-2 divide-dashed divide-ink/15">
              {page.scene.words.map((word) => (
                <div key={word.gloss} className="py-2 first:pt-0 last:pb-0">
                  <Pair pt={word.pt} en={word.en.example} es={word.es.example} />
                </div>
              ))}
            </div>
          </section>
        )}

        {page.misses.length > 0 && (
          <section className="space-y-1.5 rounded-md border-2 border-dashed border-cardinal-dark/50 px-3 py-2.5">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-cardinal-dark">o que escapou neste dia</p>
            <ul className="space-y-1.5">
              {page.misses.map((miss, i) => (
                <li key={i} className="flex items-center gap-2">
                  <AudioButton text={miss.a} languageCode={miss.lang} size="sm" />
                  <span className="min-w-0">
                    <span lang={miss.lang} className="block text-[15px] font-bold leading-snug text-eel">
                      {miss.a}
                    </span>
                    <span className="block text-xs text-wolf">{miss.q}</span>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}

        <footer className="space-y-2 border-t-2 border-dashed border-ink/20 pt-3">
          <p className="font-hand text-xl font-bold leading-tight text-wolf">
            nota {page.score}
            {page.winner === 'en' && ', ponto de Portland'}
            {page.winner === 'es' && ', ponto de Valência'}
            {page.winner === 'tie' && ', empate entre as duas'}
            {decision && isSide(page.choice) && `. Você escolheu: ${decision[page.choice].label.toLowerCase()}`}
            {gold ? '. Lembranças douradas.' : '.'}
          </p>
          {!gold && page.canRevisit && <RevisitButton dayKey={page.dayKey} revisit={revisit} />}
        </footer>
      </div>
    </article>
  );
}

/** A mesma frase nas duas linguas, com o portugues por cima e audio em cada uma. */
function Pair({ pt, en, es, big = false }: { pt: string; en: string; es: string; big?: boolean }) {
  const size = big ? 'font-hand text-[1.6rem] font-bold leading-[1.05]' : 'text-[15px] font-bold leading-snug';
  return (
    <div>
      <p className="text-xs text-wolf">{pt}</p>
      <div className="mt-1 space-y-1">
        <p className="flex items-center gap-2">
          <AudioButton text={en} languageCode="en" size="sm" />
          <span lang="en" className={`min-w-0 text-macaw-dark ${size}`}>
            {en}
          </span>
        </p>
        <p className="flex items-center gap-2">
          <AudioButton text={es} languageCode="es" size="sm" />
          <span lang="es" className={`min-w-0 text-accent-dark ${size}`}>
            {es}
          </span>
        </p>
      </div>
    </div>
  );
}
