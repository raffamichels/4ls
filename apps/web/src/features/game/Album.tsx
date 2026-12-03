import { Journey } from './journey';
import { Postcard } from './Postcard';
import { chapterAt } from './story';

/**
 * O album: todos os postais ja ganhos, do mais novo para o mais antigo.
 *
 * Rola de lado para caber no inicio sem empurrar o resto da pagina. Sem postal
 * nenhum ele diz o que falta fazer para ganhar o primeiro, em vez de sumir.
 */
export function Album({ journey }: { journey: Journey }) {
  const per = journey.fasesPerChapter;
  const fases = [...journey.fases].reverse();

  return (
    <section className="space-y-2">
      <div className="flex items-baseline justify-between px-1">
        <h2 className="section-title">Álbum</h2>
        <span className="font-hand text-xl font-bold text-wolf">
          {fases.length} {fases.length === 1 ? 'postal' : 'postais'}
        </span>
      </div>

      {fases.length === 0 ? (
        <p className="rounded-md border-2 border-dashed border-ink/40 px-4 py-6 text-center font-hand text-2xl font-bold leading-tight text-wolf">
          Nenhum postal ainda. O primeiro sai da fase de hoje.
        </p>
      ) : (
        <div className="hscroll -mx-4 flex items-start snap-x snap-mandatory gap-3 px-4 pb-3">
          {fases.map((fase) => (
            <Postcard
              key={fase.index}
              number={fase.index + 1}
              story={chapterAt(fase.chapter).fases[fase.step % per]}
              stars={fase.stars}
              dayKey={fase.dayKey}
              className="w-[19rem] shrink-0 snap-center"
            />
          ))}
        </div>
      )}
    </section>
  );
}
