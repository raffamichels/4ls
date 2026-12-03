import { useMemo, useState } from 'react';
import { AnswerOption } from '../../components/AnswerOption';
import { AudioButton } from '../../components/AudioButton';
import { LessonFooter, SkipButton } from '../../components/LessonFooter';
import { SentenceBuilder } from '../../components/SentenceBuilder';
import { Character } from './Character';
import { Miss } from './combo';
import { StampMark } from './StampMark';
import { chapterAt } from './story';

/**
 * Os dois blocos que a HISTORIA poe na sessao, e nao o planejador:
 *
 * - a revanche, que traz de volta o que escapou na fase anterior;
 * - a prova do capitulo, que cobra as sete frases da semana e rende o visto.
 *
 * Nenhum dos dois gera conteudo: usam o que o aluno ja viu (os erros dele, as
 * frases dos postais). Por isso abrem na hora, sem esperar nada.
 */

type Lang = 'en' | 'es';

const GUIDE: Record<Lang, 'maya' | 'lucia'> = { en: 'maya', es: 'lucia' };

function shuffle<T>(items: T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Embaralha as palavras de uma frase sem devolver a ordem original. */
function scramble(sentence: string): string[] {
  const words = sentence.split(/\s+/).filter(Boolean);
  if (words.length < 2) return words;
  for (let attempt = 0; attempt < 8; attempt++) {
    const mixed = shuffle(words);
    if (mixed.join(' ') !== words.join(' ')) return mixed;
  }
  return [...words].reverse();
}

/** Compara sem acento, caixa, pontuacao nem artigo inicial. */
function loose(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s']/gu, ' ')
    .replace(/^\s*(the|a|an|to|el|la|los|las|un|una)\s+/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function GuideAsks({ lang, children }: { lang: Lang; children: string }) {
  return (
    <div className="flex items-end gap-2">
      <Character id={GUIDE[lang]} bust motion="talk" className="h-16 shrink-0" />
      <p
        lang={lang}
        className="mb-2 rounded-lg rounded-bl-none border-2 border-ink bg-paper px-3 py-2 text-[15px] font-bold text-eel shadow-ink-sm"
      >
        {children}
      </p>
    </div>
  );
}

/* ---------------------------------------------------------------- revanche */

/** Nota que doura as lembrancas na volta: a mesma do servidor (`REVISIT_PASS`). */
const REVISIT_PASS = 80;

export function RevancheRunner({
  misses,
  revisit = false,
  onFinish,
  onSkip,
}: {
  misses: Miss[];
  /** A volta a uma fase antiga: mesma mecanica, outra historia e um resultado no fim. */
  revisit?: boolean;
  onFinish: (score: number) => void;
  onSkip: () => void;
}) {
  const items = useMemo(
    () => misses.filter((m) => m && m.q && m.a && (m.lang === 'en' || m.lang === 'es')).slice(0, 6),
    [misses],
  );
  const [index, setIndex] = useState(0);
  const [result, setResult] = useState<boolean | null>(null);
  const [typed, setTyped] = useState('');
  const [correct, setCorrect] = useState(0);
  const [final, setFinal] = useState<number | null>(null);

  const item = items[index];
  const chunks = useMemo(
    () => (item ? scramble(item.a).map((text) => ({ text, label: '' })) : []),
    [item],
  );

  if (!item) {
    return (
      <LessonFooter title={revisit ? 'Nada para cobrar' : 'Nada para a revanche'} detail={revisit ? 'Esta fase não deixou nada para trás.' : 'Ontem não escapou nada.'}>
        <button className="btn-primary flex-1" onClick={onSkip}>
          Continuar
        </button>
      </LessonFooter>
    );
  }

  const lang = item.lang as Lang;
  const build = item.a.trim().split(/\s+/).length >= 3;

  function answer(ok: boolean) {
    setResult(ok);
    if (ok) setCorrect((c) => c + 1);
  }

  function next() {
    if (index + 1 >= items.length) {
      const score = Math.round((correct / items.length) * 100);
      // A volta mostra o que rendeu antes de sair; a revanche segue direto.
      return revisit ? setFinal(score) : onFinish(score);
    }
    setIndex((i) => i + 1);
    setResult(null);
    setTyped('');
  }

  if (final !== null) {
    const won = final >= REVISIT_PASS;
    return (
      <div className="space-y-4">
        <div className="card space-y-2 text-center">
          <p className="font-hand text-2xl font-bold leading-none text-accent-dark">
            {correct} de {items.length}
          </p>
          <p className="font-display text-[1.75rem] font-extrabold leading-tight text-eel">
            {won ? 'Lembranças douradas' : 'Ainda não foi desta vez'}
          </p>
          <p className="text-sm leading-relaxed text-wolf">
            {won
              ? 'As duas lembranças desta fase ganharam a estrela no passaporte.'
              : `A volta pede ${REVISIT_PASS} de nota. Você pode tentar de novo quando quiser.`}
          </p>
        </div>
        <LessonFooter>
          <button className="btn-primary flex-1" onClick={() => onFinish(final)}>
            Continuar
          </button>
        </LessonFooter>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-baseline justify-between">
        <p className="-rotate-1 font-hand text-2xl font-bold leading-none text-accent-dark">
          {revisit ? 'de volta a esta fase' : 'ontem escapou esta'}
        </p>
        <span className="font-mono text-xs text-hare">
          {index + 1}/{items.length}
        </span>
      </div>

      <GuideAsks lang={lang}>
        {revisit
          ? lang === 'en'
            ? 'Remember this one?'
            : '¿Te acuerdas de esta?'
          : lang === 'en'
            ? 'One more try. You got this.'
            : 'Otra vez. Ahora sí.'}
      </GuideAsks>

      {build ? (
        <SentenceBuilder
          key={index}
          prompt={item.q}
          chunks={chunks}
          answer={item.a}
          languageCode={lang}
          answered={result !== null}
          onAnswer={answer}
          showLabels={false}
        />
      ) : (
        <div className="card space-y-3">
          <p className="text-sm text-wolf">Como se diz em {lang === 'en' ? 'inglês' : 'espanhol'}?</p>
          <p className="font-display text-2xl font-extrabold text-eel">{item.q}</p>
          <input
            key={index}
            lang={lang}
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && typed.trim() && result === null && answer(loose(typed) === loose(item.a))}
            disabled={result !== null}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            placeholder="Escreva aqui"
            className="w-full border-b-2 border-ink/40 bg-transparent py-2 font-hand text-3xl font-bold text-eel outline-none placeholder:text-hare focus:border-accent"
          />
        </div>
      )}

      {result !== null ? (
        <LessonFooter
          answer
          tone={result ? 'correct' : 'wrong'}
          title={result ? (revisit ? 'Você lembrou' : 'Revanche ganha') : `Era: ${item.a}`}
          detail={
            <span className="flex items-center gap-2">
              <AudioButton text={item.a} languageCode={lang} size="sm" />
              <span lang={lang}>{item.a}</span>
            </span>
          }
        >
          <button className="btn-primary flex-1" onClick={next}>
            Continuar
          </button>
        </LessonFooter>
      ) : (
        <LessonFooter>
          <SkipButton onSkip={onSkip} />
          {!build && (
            <button
              className="btn-primary flex-1"
              disabled={!typed.trim()}
              onClick={() => answer(loose(typed) === loose(item.a))}
            >
              Verificar
            </button>
          )}
        </LessonFooter>
      )}
    </div>
  );
}

/* ------------------------------------------------------- prova do capitulo */

/** Nota que rende o visto: a mesma do servidor (`BOSS_PASS`). */
const PASS = 70;

interface BossQuestion {
  kind: 'build' | 'meaning' | 'listen';
  lang: Lang;
  /** A frase, no idioma. */
  text: string;
  pt: string;
  options: string[];
}

const ASK: Record<BossQuestion['kind'], Record<Lang, string>> = {
  build: { en: 'How do you say this?', es: '¿Cómo se dice esto?' },
  meaning: { en: 'What does this mean?', es: '¿Qué significa esto?' },
  listen: { en: 'Listen. Which one did I say?', es: 'Escucha. ¿Cuál he dicho?' },
};

function buildQuestions(chapter: number): BossQuestion[] {
  const fases = chapterAt(chapter).fases;
  const kinds: BossQuestion['kind'][] = ['build', 'meaning', 'listen'];
  // Uma pergunta por frase e mais uma: as duas guias perguntam o mesmo tanto.
  const picks = [...shuffle(fases.map((_, i) => i)), Math.floor(Math.random() * fases.length)];

  return picks.map((faseIndex, n) => {
    const lang: Lang = n % 2 === 0 ? 'en' : 'es';
    const kind = kinds[n % kinds.length];
    const phrase = fases[faseIndex].phrase;
    const others = shuffle(fases.filter((_, i) => i !== faseIndex)).slice(0, 3);
    const options =
      kind === 'meaning'
        ? shuffle([phrase.pt, ...others.map((f) => f.phrase.pt)])
        : kind === 'listen'
          ? shuffle([phrase[lang], ...others.map((f) => f.phrase[lang])])
          : [];
    return { kind, lang, text: phrase[lang], pt: phrase.pt, options };
  });
}

export function BossRunner({
  chapter,
  onFinish,
  onSkip,
}: {
  chapter: number;
  onFinish: (score: number) => void;
  onSkip: () => void;
}) {
  const info = chapterAt(chapter);
  const [round, setRound] = useState(0);
  const questions = useMemo(() => buildQuestions(chapter), [chapter, round]);
  const [phase, setPhase] = useState<'intro' | 'play' | 'end'>('intro');
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [result, setResult] = useState<boolean | null>(null);
  const [correct, setCorrect] = useState(0);

  const question = questions[index];
  const chunks = useMemo(
    () => (question?.kind === 'build' ? scramble(question.text).map((text) => ({ text, label: '' })) : []),
    [question],
  );
  const needed = Math.ceil((PASS / 100) * questions.length);

  if (phase === 'intro') {
    return (
      <div className="space-y-5">
        <div className="rounded-lg border-2 border-ink bg-ink px-4 pb-4 pt-5 shadow-ink">
          <p className="font-hand text-2xl font-bold leading-none text-honey">a prova do capítulo {info.number}</p>
          <h2 className="font-display text-[2rem] font-extrabold leading-none tracking-[-0.02em] text-white">{info.title}</h2>
          <p className="mt-3 text-sm text-latte">
            {questions.length} perguntas, só com as frases desta semana. A Maya pergunta em inglês e a Lucía, em
            espanhol. Com {needed} acertos sai o visto.
          </p>
          <div className="mt-3 flex items-end justify-between">
            <Character id="maya" pose="think" motion="idle" className="h-32" />
            <Character id="lucia" pose="think" motion="idle" className="h-32 [animation-delay:-0.9s]" />
          </div>
        </div>
        <LessonFooter>
          <SkipButton onSkip={onSkip} label="Deixar para depois" />
          <button className="btn-play flex-1" onClick={() => setPhase('play')}>
            Começar a prova
          </button>
        </LessonFooter>
      </div>
    );
  }

  if (phase === 'end') {
    const score = Math.round((correct / questions.length) * 100);
    const passed = score >= PASS;
    return (
      <div className="space-y-5 text-center">
        <p className="font-hand text-2xl font-bold leading-none text-accent-dark">
          {correct} de {questions.length}
        </p>
        <h2 className="font-display text-[2.2rem] font-extrabold leading-none tracking-[-0.02em] text-eel">
          {passed ? 'Visto concedido' : 'Ainda não foi desta vez'}
        </h2>
        {passed ? (
          <div className="mx-auto w-48 overflow-hidden p-3">
            <StampMark
              stamp={{ id: `visto-${chapter}`, group: 'visto', title: info.title, detail: `Capítulo ${info.number} completo`, earned: true }}
              animate
              delay={300}
              className="min-h-[5.5rem]"
            />
          </div>
        ) : (
          <p className="mx-auto max-w-xs text-sm text-wolf">
            O visto pede {needed} acertos. As frases são as dos postais da semana: dá para rever no álbum e tentar de
            novo quando quiser.
          </p>
        )}
        <div className="flex items-end justify-center gap-6">
          <Character id="maya" pose={passed ? 'cheer' : 'talk'} motion="idle" className="h-28" />
          <Character id="lucia" pose={passed ? 'cheer' : 'talk'} motion="idle" className="h-28 [animation-delay:-0.9s]" />
        </div>
        <LessonFooter tone={passed ? 'correct' : 'neutral'} title={passed ? 'Prova vencida' : undefined}>
          {!passed && (
            <button
              className="btn-ghost flex-1"
              onClick={() => {
                setRound((r) => r + 1);
                setIndex(0);
                setCorrect(0);
                setPicked(null);
                setResult(null);
                setPhase('play');
              }}
            >
              Tentar de novo
            </button>
          )}
          <button className="btn-primary flex-1" onClick={() => onFinish(score)}>
            {passed ? 'Continuar' : 'Seguir sem o visto'}
          </button>
        </LessonFooter>
      </div>
    );
  }

  function answer(ok: boolean) {
    setResult(ok);
    if (ok) setCorrect((c) => c + 1);
  }

  function next() {
    if (index + 1 >= questions.length) return setPhase('end');
    setIndex((i) => i + 1);
    setPicked(null);
    setResult(null);
  }

  const right = question.kind === 'meaning' ? question.pt : question.text;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        {questions.map((_, i) => (
          <span
            key={i}
            className={`h-2 flex-1 rounded-full border-[1.5px] border-ink ${i < index ? 'bg-accent' : i === index ? 'bg-honey' : 'bg-paper'}`}
          />
        ))}
      </div>

      <GuideAsks lang={question.lang}>{ASK[question.kind][question.lang]}</GuideAsks>

      {question.kind === 'build' && (
        <SentenceBuilder
          key={`${round}-${index}`}
          prompt={question.pt}
          chunks={chunks}
          answer={question.text}
          languageCode={question.lang}
          answered={result !== null}
          onAnswer={answer}
          showLabels={false}
        />
      )}

      {question.kind !== 'build' && (
        <div className="space-y-3">
          <div className="card flex items-center gap-3">
            <AudioButton text={question.text} languageCode={question.lang} size="lg" />
            {question.kind === 'meaning' ? (
              <p lang={question.lang} className="font-hand text-[1.9rem] font-bold leading-[1.05] text-eel">
                {question.text}
              </p>
            ) : (
              <p className="text-sm text-wolf">Toque para ouvir, quantas vezes quiser.</p>
            )}
          </div>
          <div className="space-y-2">
            {question.options.map((option) => (
              <AnswerOption
                key={option}
                lang={question.kind === 'listen' ? question.lang : 'pt-BR'}
                disabled={result !== null}
                state={
                  result === null
                    ? 'idle'
                    : option === right
                      ? 'correct'
                      : option === picked
                        ? 'wrong'
                        : 'idle'
                }
                onClick={() => {
                  setPicked(option);
                  answer(option === right);
                }}
              >
                {option}
              </AnswerOption>
            ))}
          </div>
        </div>
      )}

      {result !== null ? (
        <LessonFooter
          answer
          tone={result ? 'correct' : 'wrong'}
          title={result ? 'Isso mesmo' : `Era: ${right}`}
          detail={question.kind === 'meaning' ? undefined : question.pt}
        >
          <button className="btn-primary flex-1" onClick={next}>
            Continuar
          </button>
        </LessonFooter>
      ) : (
        <LessonFooter detail={`Pergunta ${index + 1} de ${questions.length}`}>
          <SkipButton onSkip={onSkip} label="Sair da prova" confirmLabel="Sair mesmo?" />
        </LessonFooter>
      )}
    </div>
  );
}
