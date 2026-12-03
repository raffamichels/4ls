import { useEffect, useState } from 'react';
import { enablePush, PushState, pushState } from '../../lib/push';
import { errorMessage } from '../../services/api';

/**
 * Convite para ligar o lembrete diario.
 *
 * Aparece so enquanto ele esta desligado: depois de ligado, o lembrete prova
 * que existe chegando todo dia, e um controle permanente no painel seria ruido.
 * Desligar fica em Progresso (`ReminderSettings`).
 */
export function ReminderRow() {
  const [state, setState] = useState<PushState | null>(null);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  useEffect(() => {
    pushState().then(setState).catch(() => setState('off'));
  }, []);

  if (state !== 'off' && state !== 'denied') return null;

  if (state === 'denied') {
    return (
      <p className="rounded-xl border border-ink bg-paper px-4 py-3 text-xs leading-snug text-wolf">
        As notificações do Postcards estão bloqueadas neste aparelho. Para receber o lembrete das 18h,
        libere em Configurações do Chrome → Notificações.
      </p>
    );
  }

  async function enable() {
    setBusy(true);
    setFailure(null);
    try {
      setState(await enablePush());
    } catch (err) {
      setFailure(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card space-y-2">
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-eel">Lembrete às 18h</p>
          <p className="text-xs leading-snug text-wolf">
            Avisa o que tem na fase do dia. Se até as 21h você não tiver estudado, vem mais um aviso.
          </p>
        </div>
        <button className="btn-primary shrink-0 px-4" onClick={enable} disabled={busy}>
          {busy ? 'Ativando…' : 'Ativar'}
        </button>
      </div>
      {failure && <p className="text-xs text-cardinal-dark">{failure}</p>}
    </div>
  );
}
