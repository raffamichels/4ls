import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { api } from '../../services/api';

/**
 * O que a loja muda nas outras telas: a capa do passaporte, os selos colados
 * nela e a volta a uma fase antiga (que rende milhas e doura as lembrancas).
 */

/* ------------------------------------------------------------------- milhas */

/** O aviaozinho de papel: a marca das milhas em todo lugar. */
export function MilesIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinejoin="round" strokeLinecap="round" aria-hidden>
      <path d="M21 3L3 10.5l6.5 2.5L12 20l3-5.5L21 3z" />
      <path d="M9.5 13L21 3" />
    </svg>
  );
}

/* -------------------------------------------------------------------- capas */

export interface Cover {
  id: string;
  name: string;
  /** O fundo da capa. */
  bg: string;
  /** A cor da amostra na loja (a mesma do fundo, como valor). */
  swatch: string;
}

/** A capa de fabrica: nao se compra, e a de todo passaporte. */
export const DEFAULT_COVER: Cover = { id: 'padrao', name: 'Capa azul-marinho', bg: 'bg-ink', swatch: '#1B2A49' };

export const COVERS: Cover[] = [
  DEFAULT_COVER,
  { id: 'capa-couro', name: 'Capa de couro', bg: 'bg-[#5B3A21]', swatch: '#5B3A21' },
  { id: 'capa-rio', name: 'Capa verde do rio', bg: 'bg-macaw-dark', swatch: '#145A5E' },
  { id: 'capa-laranja', name: 'Capa laranja', bg: 'bg-accent-dark', swatch: '#A83C0E' },
];

const COVER_KEY = 'postcards.cover';

/**
 * A capa em uso neste aparelho. E enfeite, entao a escolha mora no aparelho;
 * so vale uma capa que a loja confirma como comprada.
 */
export function equippedCover(owned: string[]): Cover {
  try {
    const id = localStorage.getItem(COVER_KEY);
    const cover = COVERS.find((c) => c.id === id);
    if (cover && (cover.id === DEFAULT_COVER.id || owned.includes(cover.id))) return cover;
  } catch {
    // Sem armazenamento, fica a capa de fabrica.
  }
  return DEFAULT_COVER;
}

export function equipCover(id: string) {
  try {
    localStorage.setItem(COVER_KEY, id);
  } catch {
    // Idem.
  }
}

/* -------------------------------------------------------------------- selos */

const POSTAGE: Record<string, { city: string; paper: string; value: string }> = {
  'selo-portland': { city: 'Portland', paper: 'bg-macaw-soft', value: '5c' },
  'selo-valencia': { city: 'Valência', paper: 'bg-accent-soft', value: '5 pta' },
};

export function isPostage(id: string): boolean {
  return id in POSTAGE;
}

/** Um selo postal de colecionador: picote, um desenho da cidade e o valor. */
export function PostageStamp({ id, className = '' }: { id: string; className?: string }) {
  const stamp = POSTAGE[id];
  if (!stamp) return null;
  const portland = id === 'selo-portland';
  return (
    <span
      className={`inline-flex h-14 w-12 shrink-0 flex-col items-center justify-between border-2 border-dashed border-ink/70 px-1 py-1 ${stamp.paper} ${className}`}
      role="img"
      aria-label={`Selo postal de ${stamp.city}`}
    >
      <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden>
        {portland ? (
          <>
            <path d="M12 2l6 9h-3.5l5 8h-15l5-8H6z" fill="#145A5E" />
            <rect x="11" y="19" width="2" height="3" fill="#1B2A49" />
          </>
        ) : (
          <>
            <circle cx="12" cy="13" r="8" fill="#D9531C" />
            <path d="M12 5c1-2.5 3-3 5-3-.5 2.5-2 4-5 3z" fill="#3E8E5A" />
          </>
        )}
      </svg>
      <span className="font-display text-[7px] font-extrabold uppercase leading-none text-eel">{stamp.city}</span>
      <span className="font-mono text-[8px] font-bold leading-none text-wolf">{stamp.value}</span>
    </span>
  );
}

/**
 * O selo grande, como fica no album da loja: picote de verdade (os furos
 * deixam ver o fundo), a cena da cidade, o nome e o valor.
 */
export function StampArt({ id }: { id: string }) {
  const stamp = POSTAGE[id];
  if (!stamp) return null;
  const portland = id === 'selo-portland';
  return (
    <span
      className="block h-[150px] w-[120px] p-[7px]"
      style={{ background: 'radial-gradient(circle, transparent 3px, #FFFBF0 3.5px) -5px -5px / 10px 10px' }}
      role="img"
      aria-label={`Selo postal de ${stamp.city}`}
    >
      <span className="flex h-full flex-col bg-paper">
        <svg viewBox="0 0 106 100" className="block w-full flex-1" preserveAspectRatio="xMidYMid slice" aria-hidden>
          {portland ? (
            <>
              <rect width="106" height="100" fill="#D8EEEE" />
              <circle cx="82" cy="22" r="9" fill="#F9C22E" />
              {/* O monte, com neve no topo. */}
              <path d="M10 78L48 20l38 58z" fill="#1F7A80" />
              <path d="M48 20l11 17-6 5-5-6-6 6-5-5z" fill="#FFFBF0" />
              {/* Os pinheiros na frente. */}
              <path d="M22 50l11 16h-6l9 13H8l9-13h-6z" fill="#145A5E" />
              <path d="M84 56l10 14h-5l8 11H71l8-11h-5z" fill="#145A5E" />
              <rect y="79" width="106" height="21" fill="#1B2A49" />
              <path d="M0 88c9-4 17 4 26 0s17 4 26 0 17 4 26 0 17 4 28 0" fill="none" stroke="#D8EEEE" strokeWidth="2.5" strokeLinecap="round" />
            </>
          ) : (
            <>
              <rect width="106" height="100" fill="#FCE3D2" />
              <circle cx="24" cy="22" r="10" fill="#F9C22E" />
              {/* A laranja, com a folha. */}
              <circle cx="56" cy="56" r="27" fill="#D9531C" />
              <path d="M40 46c3-7 9-11 16-12" fill="none" stroke="#FCE3D2" strokeWidth="3" strokeLinecap="round" />
              <path d="M56 30c3-11 13-15 24-13-2 11-11 17-24 13z" fill="#3E8E5A" />
              <path d="M56 30c7-5 14-8 22-12" fill="none" stroke="#2B6B42" strokeWidth="1.5" />
              {/* O azulejo da cupula, embaixo. */}
              <rect y="86" width="106" height="14" fill="#1F7A80" />
              <path d="M0 86l8.8 14 8.8-14 8.8 14 8.8-14 8.8 14 8.8-14 8.8 14 8.8-14 8.8 14 8.8-14 8.8 14 8.8-14" fill="none" stroke="#FFFBF0" strokeWidth="2" />
            </>
          )}
        </svg>
        <span className="flex items-baseline justify-between gap-1 px-1.5 py-1">
          <span className="font-display text-[11px] font-extrabold uppercase leading-none tracking-[0.04em] text-eel">{stamp.city}</span>
          <span className="font-display text-[11px] font-extrabold leading-none text-accent-dark">{stamp.value}</span>
        </span>
      </span>
    </span>
  );
}

/* -------------------------------------------------------------------- volta */

/**
 * Abre a volta a uma fase antiga: um bloco curto, na sessao de hoje, com o que
 * escapou naquela fase. Vencer (80 ou mais) doura as duas lembrancas dela.
 */
export function useRevisit() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (dayKey: string) => {
      const { data } = await api.post('/study/practice', { languageCode: 'en', type: 'revisit', dayKey, minutes: 3 });
      return data as { id: string };
    },
    onSuccess: (activity) => {
      queryClient.invalidateQueries({ queryKey: ['session', 'today'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      navigate(`/sessao?activity=${activity.id}`);
    },
  });
}

/** O botao da volta, igual no passaporte, no mapa e no diario. */
export function RevisitButton({
  dayKey,
  revisit,
  className = '',
}: {
  dayKey: string;
  revisit: ReturnType<typeof useRevisit>;
  className?: string;
}) {
  const busy = revisit.isPending && revisit.variables === dayKey;
  const failed = revisit.isError && revisit.variables === dayKey;
  return (
    <div className={className}>
      <button
        type="button"
        disabled={revisit.isPending}
        onClick={() => revisit.mutate(dayKey)}
        className="press flex w-full items-center justify-between gap-2 rounded-md border-2 border-ink bg-honey px-3 py-2 text-left shadow-ink-sm"
      >
        <span className="min-w-0">
          <span className="block font-display text-[15px] font-extrabold leading-tight text-eel">
            {busy ? 'Abrindo…' : 'Voltar a esta fase'}
          </span>
          <span className="block font-hand text-lg font-bold leading-none text-eel/80">vale as duas douradas</span>
        </span>
        <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0 text-eel" role="img" aria-label="Lembrança dourada">
          <path fill="#FFFBF0" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" d="M12 2.6l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.5l-5.9 3.1 1.2-6.5L2.5 9.5l6.6-.9z" />
        </svg>
      </button>
      {failed && <p className="mt-1 text-xs text-cardinal-dark">Não deu para abrir a volta agora. Tente de novo.</p>}
    </div>
  );
}
