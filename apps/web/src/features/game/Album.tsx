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
        <h2 className="section-label">Seu álbum</h2>
        <span className="text-[13px] font-bold text-wolf">
          {fases.length} {fases.length === 1 ? 'postal' : 'postais'}
        </span>
      </div>

      {fases.length === 0 ? (
        <p className="card text-sm text-wolf">
          Ainda vazio. Jogue a fase de hoje no mapa e o primeiro postal entra aqui, com a frase do dia
          em inglês e em espanhol.
        </p>
      ) : (
        <div className="hscroll -mx-4 flex snap-x snap-mandatory gap-3 px-4 pb-2">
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
