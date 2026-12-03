import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../services/api';
import { formatDay, JOURNEY_KEY } from './journey';
import { COVERS, DEFAULT_COVER, equipCover, equippedCover, MilesIcon, PostageStamp } from './store';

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

/**
 * A loja do viajante.
 *
 * Tudo aqui se paga com milhas, e milha so se ganha jogando: a fase do dia, as
 * estrelas, os pedidos das guias, a revanche, a volta, a prova. A loja mostra
 * a conta inteira, para o saldo nunca parecer tirado do nada.
 */
export function StorePage() {
  const queryClient = useQueryClient();
  const { data: wallet, isLoading, isError } = useQuery<Wallet>({
    queryKey: STORE_KEY,
    queryFn: async () => (await api.get('/game/store')).data,
  });
  const [confirming, setConfirming] = useState<string | null>(null);
  const [cover, setCover] = useState<string | null>(null);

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

  function use(id: string) {
    equipCover(id);
    setCover(id);
  }

  function buyButton(item: StoreItem) {
    if (confirming === item.id) {
      return (
        <div className="flex items-center gap-2">
          <button type="button" className="btn-ghost px-3 py-2 text-sm" onClick={() => setConfirming(null)} disabled={buy.isPending}>
            Não
          </button>
          <button type="button" className="btn-primary px-3 py-2 text-sm" onClick={() => buy.mutate(item.id)} disabled={buy.isPending}>
            {buy.isPending ? 'Comprando…' : `Gastar ${item.cost}`}
          </button>
        </div>
      );
    }
    return (
      <button
        type="button"
        disabled={!item.canBuy}
        onClick={() => {
          buy.reset();
          setConfirming(item.id);
        }}
        className={`press inline-flex shrink-0 items-center gap-1.5 rounded-md border-2 px-3 py-2 font-display text-[15px] font-extrabold ${
          item.canBuy ? 'border-ink bg-honey text-eel shadow-ink-sm' : 'border-dashed border-ink/30 text-hare'
        }`}
      >
        <MilesIcon />
        {item.cost}
      </button>
    );
  }

  return (
    <div className="space-y-7">
      {/* ------------------------------------------------------------ saldo */}
      <section className="-mx-4 -mt-[calc(env(safe-area-inset-top)+1.5rem)] bg-ink px-4 pb-5 pt-[calc(env(safe-area-inset-top)+1rem)] sm:mx-0 sm:mt-0 sm:rounded-lg">
        <Link to="/" className="press -ml-1 inline-flex items-center gap-1 text-sm font-bold text-latte">
          <svg viewBox="0 0 24 24" className="h-4 w-4 rotate-180" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M9 5l7 7-7 7" />
          </svg>
          Mapa
        </Link>
        <p className="mt-2 font-hand text-2xl font-bold leading-none text-honey">o que a viagem pagou</p>
        <h1 className="font-display text-[2.4rem] font-extrabold leading-none tracking-[-0.02em] text-white">Loja</h1>
        <div className="mt-4 flex items-end justify-between gap-3 rounded-lg border-2 border-latte/50 px-4 py-3">
          <div>
            <p className="flex items-center gap-2 font-display text-[2.5rem] font-extrabold leading-none tabular-nums text-honey">
              <MilesIcon className="h-7 w-7" />
              {wallet.balance}
            </p>
            <p className="mt-1 text-xs font-semibold text-latte">milhas para gastar</p>
          </div>
          <p className="text-right font-hand text-xl font-bold leading-tight text-latte">
            {wallet.earned} ganhas
            <br />
            {wallet.spent} gastas
          </p>
        </div>
      </section>

      {buy.isError && (
        <p className="rounded-md border-2 border-cardinal-dark bg-cardinal-soft px-3 py-2 text-sm font-semibold text-cardinal-dark">
          A compra não foi feita. Nenhuma milha saiu do saldo.
        </p>
      )}

      {/* ------------------------------------------------------ dia de folga */}
      {folga && (
        <section className="space-y-2">
          <h2 className="section-title px-1">Para a sequência</h2>
          <div className="card space-y-3">
            <div className="flex items-start gap-3">
              <span className="flex h-14 w-14 shrink-0 -rotate-3 items-center justify-center rounded-md border-2 border-ink bg-bee-soft">
                <svg viewBox="0 0 24 24" className="h-8 w-8 text-eel" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" />
                </svg>
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-display text-lg font-extrabold leading-tight text-eel">{folga.name}</p>
                <p className="mt-0.5 text-sm leading-snug text-wolf">{folga.detail}</p>
              </div>
            </div>
            <div className="flex items-center justify-between gap-3 border-t-2 border-dashed border-ink/20 pt-3">
              <p className="font-hand text-xl font-bold leading-tight text-eel">
                {folga.owned === 0 ? 'nenhum guardado' : folga.owned === 1 ? '1 guardado' : `${folga.owned} guardados`}
                <span className="text-wolf"> de {folga.max}</span>
              </p>
              {buyButton(folga)}
            </div>
            {folga.why && confirming !== folga.id && <p className="text-xs font-semibold text-wolf">{folga.why}</p>}
            {wallet.folgas.used.length > 0 && (
              <p className="text-xs text-wolf">Já usados: {wallet.folgas.used.map(formatDay).join(', ')}.</p>
            )}
          </div>
        </section>
      )}

      {/* ------------------------------------------------------------ capas */}
      <section className="space-y-2">
        <h2 className="section-title px-1">Capa do passaporte</h2>
        <div className="card space-y-0 p-0">
          <ul className="divide-y-2 divide-dashed divide-ink/20">
            <CoverRow
              name={DEFAULT_COVER.name}
              detail="A capa de todo passaporte."
              swatch={DEFAULT_COVER.swatch}
              action={<UseButton active={using === DEFAULT_COVER.id} onUse={() => use(DEFAULT_COVER.id)} />}
            />
            {capas.map((item) => {
              const look = COVERS.find((c) => c.id === item.id);
              return (
                <CoverRow
                  key={item.id}
                  name={item.name}
                  detail={item.owned > 0 ? item.detail : (item.why ?? item.detail)}
                  swatch={look?.swatch ?? DEFAULT_COVER.swatch}
                  action={item.owned > 0 ? <UseButton active={using === item.id} onUse={() => use(item.id)} /> : buyButton(item)}
                />
              );
            })}
          </ul>
        </div>
      </section>

      {/* ------------------------------------------------------------ selos */}
      <section className="space-y-2">
        <h2 className="section-title px-1">Selos de colecionador</h2>
        <div className="card space-y-0 p-0">
          <ul className="divide-y-2 divide-dashed divide-ink/20">
            {selos.map((item) => (
              <li key={item.id} className="flex items-center gap-3 px-3 py-3">
                <PostageStamp id={item.id} className={item.owned > 0 ? 'rotate-3' : 'opacity-60'} />
                <div className="min-w-0 flex-1">
                  <p className="font-display text-base font-extrabold leading-tight text-eel">{item.name}</p>
                  <p className="text-xs leading-snug text-wolf">{item.owned > 0 ? 'Colado na capa do passaporte.' : (item.why ?? item.detail)}</p>
                </div>
                {item.owned > 0 ? <Owned /> : buyButton(item)}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ------------------------------------------------------------ conta */}
      <section className="space-y-2">
        <h2 className="section-title px-1">De onde vêm as milhas</h2>
        <div className="card space-y-0 p-0">
          <ul className="divide-y-2 divide-dashed divide-ink/20">
            {wallet.lines.map((line) => (
              <li key={line.label} className="flex items-baseline justify-between gap-3 px-4 py-2.5">
                <span className="text-sm font-semibold text-eel">
                  {line.label}
                  <span className="ml-1.5 font-hand text-lg font-bold text-wolf">x{line.count}</span>
                </span>
                <span className="font-display text-base font-extrabold tabular-nums text-bee-dark">+{line.miles}</span>
              </li>
            ))}
          </ul>
        </div>
        <p className="px-1 text-xs leading-relaxed text-wolf">
          Cada fase vale 10 milhas, cada estrela 5, cada pedido cumprido 5. Revanche ganha vale 10, volta vencida 15, semana cheia 25 e a prova do capítulo 40.
        </p>
      </section>
    </div>
  );
}

function CoverRow({ name, detail, swatch, action }: { name: string; detail: string; swatch: string; action: React.ReactNode }) {
  return (
    <li className="flex items-center gap-3 px-3 py-3">
      <span
        className="flex h-14 w-10 shrink-0 -rotate-3 flex-col items-center justify-center rounded-sm border-2 border-ink"
        style={{ backgroundColor: swatch }}
        aria-hidden
      >
        <span className="h-3.5 w-3.5 rounded-full border-2 border-honey" />
        <span className="mt-1 h-0.5 w-4 bg-honey" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-display text-base font-extrabold leading-tight text-eel">{name}</p>
        <p className="text-xs leading-snug text-wolf">{detail}</p>
      </div>
      {action}
    </li>
  );
}

function UseButton({ active, onUse }: { active: boolean; onUse: () => void }) {
  if (active) return <Owned label="em uso" />;
  return (
    <button type="button" onClick={onUse} className="press shrink-0 rounded-md border-2 border-ink bg-paper px-3 py-2 font-display text-sm font-extrabold text-eel shadow-ink-sm">
      Usar
    </button>
  );
}

function Owned({ label = 'é seu' }: { label?: string }) {
  return (
    <span className="shrink-0 -rotate-6 rounded-sm border-[3px] border-double border-grass-dark px-2 py-0.5 font-display text-xs font-extrabold uppercase tracking-[0.06em] text-grass-dark">
      {label}
    </span>
  );
}
