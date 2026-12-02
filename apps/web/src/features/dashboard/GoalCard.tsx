import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FormEvent, useState } from 'react';
import { ProgressBar } from '../../components/ProgressBar';
import { languageTheme } from '../../lib/ui';
import { api, errorMessage } from '../../services/api';
import { DashboardLanguage } from '../../types';

const CEFR = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

interface Goal {
  id: string;
  languageCode: string;
  languageName: string;
  deadline: string;
  state: 'achieved' | 'exam_ready' | 'growing' | 'cooldown' | 'overdue';
  currentLevel: string;
  targetLevel: string;
  levelsToGo: number;
  composite: number;
  examScore: number;
  toNextExam: number;
  daysLeft: number;
  message: string;
}

/**
 * A meta pessoal: chegar a um nivel num idioma ate uma data.
 *
 * Mostra as duas distancias de proposito. O destino ("B1 ate junho") e o
 * porque; o passo de agora ("faltam 12 pontos para abrir o exame") e o que a
 * sessao de hoje move. Meta que so mostra o destino nao diz o que fazer hoje.
 */
export function GoalCard({ languages }: { languages: DashboardLanguage[] }) {
  const [editing, setEditing] = useState(false);

  const goal = useQuery<Goal | null>({
    queryKey: ['goal'],
    queryFn: async () => (await api.get('/goals/current')).data || null,
    staleTime: 60_000,
  });

  if (goal.isLoading) return null;

  if (!goal.data || editing) {
    return (
      <GoalForm
        languages={languages}
        current={goal.data ?? null}
        onDone={() => setEditing(false)}
        onCancel={goal.data ? () => setEditing(false) : undefined}
      />
    );
  }

  const g = goal.data;
  const theme = languageTheme(g.languageCode);
  const deadline = new Date(g.deadline).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short', year: 'numeric' });

  return (
    <section className="card space-y-3">
      <div className="flex items-baseline justify-between gap-3">
        <p className="section-label">Sua meta</p>
        <button className="text-xs text-wolf underline" onClick={() => setEditing(true)}>
          Mudar
        </button>
      </div>

      <div>
        <p className="font-display text-lg font-semibold leading-tight text-eel">
          {g.languageName} <span className="font-mono">{g.targetLevel}</span> até {deadline}
        </p>
        <p className="mt-0.5 text-xs text-wolf">
          {g.state === 'achieved'
            ? 'Cumprida.'
            : g.daysLeft >= 0
              ? `${g.daysLeft} ${g.daysLeft === 1 ? 'dia' : 'dias'} · hoje você está no ${g.currentLevel}`
              : `Prazo vencido · hoje você está no ${g.currentLevel}`}
        </p>
      </div>

      {/* A escada inteira, com o degrau atual marcado: o destino a vista. */}
      <div className="flex items-center gap-1.5" aria-hidden>
        {CEFR.slice(CEFR.indexOf(g.currentLevel), CEFR.indexOf(g.targetLevel) + 1).map((level, i) => (
          <span
            key={level}
            className={`rounded-lg px-2 py-0.5 font-mono text-xs font-semibold ${
              i === 0 ? `${theme.bg} text-white` : 'bg-swan text-wolf'
            }`}
          >
            {level}
          </span>
        ))}
      </div>

      {g.state !== 'achieved' && (
        <div className="space-y-1.5">
          <div className="flex items-baseline justify-between text-xs">
            <span className="text-wolf">Até o próximo exame</span>
            <span className="font-mono text-hare">
              {g.composite}/{g.examScore}
            </span>
          </div>
          <ProgressBar value={g.composite} max={g.examScore} size="sm" tone={theme.bg} />
        </div>
      )}

      <p className="text-sm leading-snug text-eel">{g.message}</p>
    </section>
  );
}

function GoalForm({
  languages,
  current,
  onDone,
  onCancel,
}: {
  languages: DashboardLanguage[];
  current: Goal | null;
  onDone: () => void;
  onCancel?: () => void;
}) {
  const queryClient = useQueryClient();
  const initial = languages.find((l) => l.code === current?.languageCode) ?? languages[languages.length - 1];
  const [languageCode, setLanguageCode] = useState(initial?.code ?? '');
  const language = languages.find((l) => l.code === languageCode);
  const options = language ? CEFR.slice(CEFR.indexOf(language.currentLevel) + 1) : [];
  const [targetLevel, setTargetLevel] = useState(current?.targetLevel ?? options[0] ?? '');
  const [deadline, setDeadline] = useState(() => {
    if (current) return current.deadline.slice(0, 10);
    const d = new Date();
    d.setMonth(d.getMonth() + 6);
    return d.toISOString().slice(0, 10);
  });

  const save = useMutation({
    mutationFn: async () =>
      (await api.put('/goals', { languageCode, targetLevel, deadline: new Date(`${deadline}T23:59:00`).toISOString() })).data,
    onSuccess: (data) => {
      queryClient.setQueryData(['goal'], data);
      onDone();
    },
  });

  function submit(e: FormEvent) {
    e.preventDefault();
    save.mutate();
  }

  if (!language) return null;

  return (
    <form onSubmit={submit} className="card space-y-3">
      <div>
        <p className="section-label">{current ? 'Mudar a meta' : 'Defina uma meta'}</p>
        <p className="mt-1 text-sm text-wolf">
          Aonde você quer chegar, e até quando. O app mede o caminho pelos exames de promoção.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <label className="text-xs text-wolf">
          Idioma
          <select
            className="input mt-1"
            value={languageCode}
            onChange={(e) => {
              const next = languages.find((l) => l.code === e.target.value);
              setLanguageCode(e.target.value);
              if (next) setTargetLevel(CEFR[CEFR.indexOf(next.currentLevel) + 1] ?? '');
            }}
          >
            {languages.map((l) => (
              <option key={l.code} value={l.code}>
                {l.name} ({l.currentLevel})
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs text-wolf">
          Chegar ao
          <select className="input mt-1" value={targetLevel} onChange={(e) => setTargetLevel(e.target.value)}>
            {options.map((level) => (
              <option key={level} value={level}>
                {level}
              </option>
            ))}
          </select>
        </label>
      </div>

      <label className="block text-xs text-wolf">
        Até
        <input
          type="date"
          className="input mt-1"
          value={deadline}
          min={new Date(Date.now() + 86_400_000).toISOString().slice(0, 10)}
          onChange={(e) => setDeadline(e.target.value)}
        />
      </label>

      {save.isError && (
        <p className="rounded-md bg-cardinal-soft px-3 py-2 text-sm text-cardinal-dark">
          {errorMessage(save.error)}
        </p>
      )}

      <div className="flex gap-2">
        {onCancel && (
          <button type="button" className="btn-blue flex-1" onClick={onCancel}>
            Cancelar
          </button>
        )}
        <button type="submit" className="btn-primary flex-1" disabled={save.isPending || !targetLevel}>
          {save.isPending ? 'Salvando…' : 'Salvar meta'}
        </button>
      </div>
    </form>
  );
}
