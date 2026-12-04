import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../services/api';
import { formatDay, JOURNEY_KEY } from './journey';
import { COVERS, DEFAULT_COVER, equipCover, equippedCover, MilesIcon, StampArt } from './store';

interface StoreItem {
  id: string;
  kind: 'folga' | 'capa' | 'selo';
  name: string;
  detail: string;
  cost: number;
  max: number;
  owned: number;
  canBuy: boolean;
  why: string | null;
}

interface Wallet {
  balance: number;
  earned: number;
  spent: number;
  lines: Array<{ label: string; count: number; miles: number }>;
  items: StoreItem[];
  folgas: { held: number; used: string[] };
}

const STORE_KEY = ['game', 'store'] as const;

/** A etiqueta de preco: ponta do lado do barbante. */
const TAG = 'polygon(13px 0, 100% 0, 100% 100%, 13px 100%, 0 50%)';

/** A borda rasgada do recibo: dentes embaixo. */
const TEETH = 22;
const RECEIPT = `polygon(0 0, 100% 0, 100% calc(100% - 7px), ${Array.from({ length: TEETH * 2 - 1 }, (_, i) => {
  const x = 100 - ((i + 1) * 100) / (TEETH * 2);
  return `${x.toFixed(2)}% ${i % 2 === 0 ? '100%' : 'calc(100% - 7px)'}`;
}).join(', ')}, 0 calc(100% - 7px))`;

/**
 * A loja do viajante.
 *
 * Nada de lista de produtos: cada coisa aparece como o objeto que e. O saldo e
 * um cartao de embarque, o dia de folga e um vale destacavel, as capas ficam
 * em pe numa prateleira, os selos num album de fundo escuro e a conta das
 * milhas sai num recibo. Tudo se paga com milhas, e milha so se ganha jogando.
 */
export function StorePage() {
  const queryClient = useQueryClient();
  const { data: wallet, isLoading, isError } = useQuery<Wallet>({
    queryKey: STORE_KEY,
    queryFn: async () => (await api.get('/game/store')).data,
  });
  const [confirming, setConfirming] = useState<string | null>(null);
  const [cover, setCover] = useState<string | null>(null);
  const [looking, setLooking] = useState<string | null>(null);

  const buy = useMutation({
    mutationFn: async (item: string) => (await api.post('/game/store/buy', { item })).data as Wallet,
    onSuccess: (next) => {
      queryClient.setQueryData(STORE_KEY, next);
      queryClient.invalidateQueries({ queryKey: JOURNEY_KEY });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      setConfirming(null);
    },
  });

  if (isError) {
    return <p className="card text-sm text-wolf">A loja não abriu agora. Volte ao mapa e tente de novo.</p>;
  }
  if (isLoading || !wallet) {
    return <div className="h-[60vh] animate-pulse rounded-lg bg-ink/10" />;
  }

  const owned = wallet.items.filter((i) => i.owned > 0).map((i) => i.id);
  const using = cover ?? equippedCover(owned).id;
  const folga = wallet.items.find((i) => i.kind === 'folga');
  const capas = wallet.items.filter((i) => i.kind === 'capa');
  const selos = wallet.items.filter((i) => i.kind === 'selo');
  const earning = wallet.lines.filter((line) => line.miles > 0);

  // A capa que esta na mao: a que o viajante tocou, ou a que ele usa.
  const shown = looking ?? using;
  const shownItem = capas.find((i) => i.id === shown);
  const shownOwned = shown === DEFAULT_COVER.id || (shownItem?.owned ?? 0) > 0;

  function use(id: string) {
    equipCover(id);
    setCover(id);
  }

  /** A etiqueta de preco; tocada, vira a pergunta "gastar?". */
  function price(item: StoreItem) {
    if (confirming === item.id) {
      return (
        <span className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            className="press rounded-md border-2 border-ink bg-paper px-2.5 py-1.5 font-display text-[13px] font-extrabold text-eel"
            onClick={() => setConfirming(null)}
            disabled={buy.isPending}
          >
            Não
          </button>
          <button
            type="button"
            className="press rounded-md border-2 border-ink bg-accent px-2.5 py-1.5 font-display text-[13px] font-extrabold text-white"
            onClick={() => buy.mutate(item.id)}
            disabled={buy.isPending}
          >
            {buy.isPending ? 'Comprando…' : `Gastar ${item.cost}`}
          </button>
        </span>
      );
    }
    return (
      <button
        type="button"
        disabled={!item.canBuy}
        aria-label={`Comprar ${item.name} por ${item.cost} milhas`}
        onClick={() => {
          buy.reset();
          setConfirming(item.id);
        }}
        className="press relative shrink-0 -rotate-3"
        style={item.canBuy ? { filter: 'drop-shadow(0 3px 0 #1B2A49)' } : undefined}
      >
        <span className={`block p-[2px] ${item.canBuy ? 'bg-ink' : 'bg-ink/30'}`} style={{ clipPath: TAG }}>
          <span
            className={`flex items-center gap-1.5 py-1.5 pl-7 pr-3 font-display text-[15px] font-extrabold tabular-nums ${
              item.canBuy ? 'bg-honey text-eel' : 'bg-swan text-hare'
            }`}
            style={{ clipPath: TAG }}
          >
            <MilesIcon />
            {item.cost}
          </span>
        </span>
        {/* O furo do barbante. */}
        <span className={`absolute left-3 top-1/2 h-1.5 w-1.5 -translate-y-1/2 rounded-full ${item.canBuy ? 'bg-ink' : 'bg-ink/40'}`} aria-hidden />
      </button>
    );
  }

  return (
    <div className="space-y-8">
      {/* ------------------------------------------------------------ saldo */}
      <section className="-mx-4 -mt-[calc(env(safe-area-inset-top)+1.5rem)] bg-ink px-4 pb-6 pt-[calc(env(safe-area-inset-top)+1rem)] sm:mx-0 sm:mt-0 sm:rounded-lg">
        <Link to="/" className="press -ml-1 inline-flex items-center gap-1 text-sm font-bold text-latte">
          <svg viewBox="0 0 24 24" className="h-4 w-4 rotate-180" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M9 5l7 7-7 7" />
          </svg>
          Mapa
        </Link>
        <p className="mt-2 font-hand text-2xl font-bold leading-none text-honey">o que a viagem pagou</p>
        <h1 className="font-display text-[2.4rem] font-extrabold leading-none tracking-[-0.02em] text-white">Loja</h1>

        {/* O cartao de embarque: o saldo no corpo, a conta no canhoto. */}
        <div className="relative mt-5 flex -rotate-1 rounded-md bg-paper text-eel">
          <div className="min-w-0 flex-1 px-4 py-3">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-wolf">Cartão de milhas</p>
            <p className="mt-1 flex items-center gap-2 font-display text-[2.75rem] font-extrabold leading-none tabular-nums">
              <MilesIcon className="h-7 w-7 text-accent" />
              {wallet.balance}
            </p>
            <p className="font-hand text-xl font-bold leading-tight text-accent-dark">para gastar</p>
          </div>
          <div className="relative flex w-[6.75rem] shrink-0 flex-col justify-center gap-2 border-l-2 border-dashed border-ink/40 px-3 py-3">
            <span className="absolute -left-[7px] -top-[6px] h-3 w-3 rounded-full bg-ink" aria-hidden />
            <span className="absolute -bottom-[6px] -left-[7px] h-3 w-3 rounded-full bg-ink" aria-hidden />
            <p>
              <span className="block text-[10px] font-extrabold uppercase tracking-[0.12em] text-wolf">Ganhas</span>
              <span className="block font-display text-lg font-extrabold leading-none tabular-nums">{wallet.earned}</span>
            </p>
            <p>
              <span className="block text-[10px] font-extrabold uppercase tracking-[0.12em] text-wolf">Gastas</span>
              <span className="block font-display text-lg font-extrabold leading-none tabular-nums">{wallet.spent}</span>
            </p>
          </div>
        </div>
      </section>

      {buy.isError && (
        <p className="rounded-md border-2 border-cardinal-dark bg-cardinal-soft px-3 py-2 text-sm font-semibold text-cardinal-dark">
          A compra não foi feita. Nenhuma milha saiu do saldo.
        </p>
      )}

      {/* ------------------------------------------------------ dia de folga */}
      {folga && (
        <section className="space-y-3">
          <div className="flex items-baseline justify-between gap-3 px-1">
            <h2 className="section-title">Dia de folga</h2>
            <span className="font-hand text-xl font-bold text-wolf">
              {folga.owned === 0 ? 'nenhum guardado' : folga.owned === 1 ? '1 guardado' : `${folga.owned} guardados`}
            </span>
          </div>

          {/* O vale destacavel. No canhoto, os lugares dos vales guardados. */}
          <div className="relative flex rotate-[0.6deg] rounded-md border-2 border-ink bg-bee-soft shadow-ink-sm">
            <div className="min-w-0 flex-1 px-4 py-3">
              <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-bee-dark">Vale</p>
              <p className="font-display text-[1.6rem] font-extrabold leading-none tracking-[-0.01em] text-eel">um dia sem jogar</p>
              <p className="mt-1.5 font-hand text-xl font-bold leading-[1.05] text-wolf">faltou um dia? a sequência continua.</p>
            </div>
            <div className="relative flex w-[4.5rem] shrink-0 flex-col items-center justify-center gap-1.5 border-l-2 border-dashed border-ink/50 py-3">
              <span className="absolute -left-[7px] -top-[7px] h-3 w-3 rounded-full border-2 border-ink bg-snow" aria-hidden />
              <span className="absolute -bottom-[7px] -left-[7px] h-3 w-3 rounded-full border-2 border-ink bg-snow" aria-hidden />
              {Array.from({ length: folga.max }, (_, i) => (
                <span
                  key={i}
                  className={`flex h-8 w-8 items-center justify-center rounded-full ${
                    i < folga.owned ? 'border-2 border-ink bg-honey text-eel' : 'border-2 border-dashed border-ink/35 text-ink/30'
                  }`}
                  aria-hidden
                >
                  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
                    <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" />
                  </svg>
                </span>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 px-1">
            <p className="min-w-0 text-[13px] leading-snug text-wolf">
              {confirming === folga.id
                ? 'Gastar as milhas neste vale?'
                : (folga.why ?? 'Ele é usado sozinho no dia que você faltar. Dá para guardar até 2.')}
            </p>
            {price(folga)}
          </div>
          {wallet.folgas.used.length > 0 && (
            <p className="px-1 font-hand text-lg font-bold leading-tight text-wolf">já usados: {wallet.folgas.used.map(formatDay).join(', ')}</p>
          )}
        </section>
      )}

      {/* ------------------------------------------------------------ capas */}
      <section className="space-y-3">
        <div className="flex items-baseline justify-between gap-3 px-1">
          <h2 className="section-title">Capas</h2>
          <span className="font-hand text-xl font-bold text-wolf">toque para ver</span>
        </div>

        {/* A prateleira: os passaportes em pe, o escolhido puxado para fora. */}
        <div>
          <div className="grid grid-cols-4 items-end gap-2 px-2">
            {COVERS.map((look, i) => {
              const item = capas.find((c) => c.id === look.id);
              const mine = look.id === DEFAULT_COVER.id || (item?.owned ?? 0) > 0;
              const picked = shown === look.id;
              return (
                <button
                  key={look.id}
                  type="button"
                  aria-pressed={picked}
                  aria-label={`${look.name}${using === look.id ? ', em uso' : mine ? ', é sua' : ''}`}
                  onClick={() => {
                    setLooking(look.id);
                    setConfirming(null);
                  }}
                  className={`relative mx-auto flex h-[5.75rem] w-full max-w-[4.25rem] flex-col items-center justify-center gap-1.5 rounded-t-[3px] rounded-br-[3px] rounded-bl-[9px] border-2 border-b-0 border-ink transition-transform duration-200 ease-out ${
                    picked ? '-translate-y-3 -rotate-3' : i % 2 === 0 ? 'rotate-1' : '-rotate-1'
                  } ${mine ? '' : 'opacity-80'}`}
                  style={{ backgroundColor: look.swatch }}
                >
                  <span className="text-[6.5px] font-extrabold uppercase tracking-[0.16em] text-honey">Passaporte</span>
                  <svg viewBox="0 0 24 24" className="h-7 w-7 text-honey" fill="none" stroke="currentColor" strokeWidth={1.6} aria-hidden>
                    <circle cx="12" cy="12" r="8.5" />
                    <path d="M3.5 12h17M12 3.5c3 3 3 14 0 17M12 3.5c-3 3-3 14 0 17" />
                  </svg>
                  {using === look.id && (
                    <span className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full border-2 border-ink bg-grass text-white" aria-hidden>
                      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round">
                        <path d="M5 12.5l4.5 4.5L19 7.5" />
                      </svg>
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <div className="h-2.5 rounded-sm border-2 border-ink bg-[#B98A4E] shadow-ink-sm" aria-hidden />
        </div>

        <div className="flex items-center justify-between gap-3 px-1 pt-1">
          <div className="min-w-0">
            <p className="font-display text-lg font-extrabold leading-tight text-eel">
              {COVERS.find((c) => c.id === shown)?.name ?? DEFAULT_COVER.name}
            </p>
            <p className="text-[13px] leading-snug text-wolf">
              {confirming === shown
                ? 'Gastar as milhas nesta capa?'
                : shown === DEFAULT_COVER.id
                  ? 'A capa de todo passaporte.'
                  : shownOwned
                    ? (shownItem?.detail ?? '')
                    : (shownItem?.why ?? shownItem?.detail ?? '')}
            </p>
          </div>
          {shownOwned ? (
            using === shown ? (
              <Mark label="em uso" />
            ) : (
              <button type="button" onClick={() => use(shown)} className="press shrink-0 rounded-md border-2 border-ink bg-paper px-3 py-2 font-display text-sm font-extrabold text-eel shadow-ink-sm">
                Usar esta
              </button>
            )
          ) : (
            shownItem && price(shownItem)
          )}
        </div>
      </section>

      {/* ------------------------------------------------------------ selos */}
      <section className="space-y-3">
        <div className="flex items-baseline justify-between gap-3 px-1">
          <h2 className="section-title">Selos</h2>
          <span className="font-hand text-xl font-bold text-wolf">vão colados na capa</span>
        </div>

        {/* A folha do album de selos: fundo escuro, um selo por cidade. */}
        <div className="grid grid-cols-2 gap-x-2 gap-y-3 rounded-md bg-ink px-2 pb-4 pt-5">
          {selos.map((item, i) => (
            <div key={item.id} className="flex flex-col items-center gap-3">
              <div className={`relative ${i % 2 === 0 ? '-rotate-2' : 'rotate-2'}`}>
                <StampArt id={item.id} />
                {item.owned > 0 && (
                  <span className="absolute -right-4 -top-2">
                    <Mark label="é seu" />
                  </span>
                )}
              </div>
              {item.owned > 0 ? (
                <p className="font-hand text-xl font-bold leading-none text-latte">colado na capa</p>
              ) : (
                <>
                  {price(item)}
                  {item.why && confirming !== item.id && <p className="-mt-1 font-hand text-lg font-bold leading-none text-latte">{item.why.toLowerCase()}</p>}
                </>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* ------------------------------------------------------------ conta */}
      <section className="space-y-3">
        <div className="flex items-baseline justify-between gap-3 px-1">
          <h2 className="section-title">A conta</h2>
          <span className="font-hand text-xl font-bold text-wolf">milha só se ganha jogando</span>
        </div>

        {/* O recibo: de onde veio cada milha, sem linha zerada. */}
        <div className="px-3" style={{ filter: 'drop-shadow(0 0 1px #1B2A49) drop-shadow(0 3px 0 rgba(27,42,73,0.28))' }}>
          <div className="-rotate-1 bg-white px-5 pb-7 pt-4 text-eel" style={{ clipPath: RECEIPT }}>
            <p className="text-center text-[11px] font-extrabold uppercase tracking-[0.18em]">Portland · Valência</p>
            <p className="text-center font-hand text-xl font-bold leading-none text-wolf">recibo da viagem</p>
            <div className="my-3 border-t-2 border-dashed border-ink/30" />
            {earning.length === 0 ? (
              <p className="py-2 text-center text-sm text-wolf">Nenhuma milha ainda. A primeira fase já rende.</p>
            ) : (
              <ul className="space-y-1.5">
                {earning.map((line) => (
                  <li key={line.label} className="flex items-baseline gap-2 text-sm">
                    <span className="font-semibold">
                      {line.count} × {line.label.toLowerCase()}
                    </span>
                    <span className="min-w-[1rem] flex-1 border-b-2 border-dotted border-ink/30" aria-hidden />
                    <span className="font-display font-extrabold tabular-nums">{line.miles}</span>
                  </li>
                ))}
              </ul>
            )}
            <div className="my-3 border-t-2 border-dashed border-ink/30" />
            <ul className="space-y-1 text-sm">
              <li className="flex items-baseline justify-between">
                <span className="font-semibold">Ganhas</span>
                <span className="font-display font-extrabold tabular-nums">{wallet.earned}</span>
              </li>
              <li className="flex items-baseline justify-between">
                <span className="font-semibold">Gastas na loja</span>
                <span className="font-display font-extrabold tabular-nums">{wallet.spent > 0 ? `−${wallet.spent}` : 0}</span>
              </li>
              <li className="flex items-baseline justify-between pt-1">
                <span className="text-[11px] font-extrabold uppercase tracking-[0.14em]">Saldo</span>
                <span className="font-display text-2xl font-extrabold leading-none tabular-nums text-accent-dark">{wallet.balance}</span>
              </li>
            </ul>
          </div>
        </div>

        <p className="px-1 text-xs leading-relaxed text-wolf">
          Cada fase vale 10 milhas, cada estrela 5, cada pedido cumprido 5. Revanche ganha vale 10, volta vencida 15, semana cheia 25 e a prova do capítulo 40.
        </p>
      </section>
    </div>
  );
}

/** O carimbo de posse, o mesmo traco dos carimbos do passaporte. */
function Mark({ label }: { label: string }) {
  return (
    <span className="inline-block shrink-0 -rotate-6 rounded-sm border-[3px] border-double border-grass-dark bg-paper px-2 py-0.5 font-display text-xs font-extrabold uppercase tracking-[0.06em] text-grass-dark">
      {label}
    </span>
  );
}
