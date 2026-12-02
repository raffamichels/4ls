import { useEffect, useState } from 'react';
import { disablePush, enablePush, PushState, pushState } from '../../lib/push';
import { api, errorMessage } from '../../services/api';

/** Liga, desliga e testa o lembrete diario deste aparelho. */
export function ReminderSettings() {
  const [state, setState] = useState<PushState | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  useEffect(() => {
    pushState().then(setState).catch(() => setState('off'));
  }, []);

  if (state === null || state === 'unsupported') return null;

  async function run(action: () => Promise<PushState | void>, done?: string) {
    setBusy(true);
    setNote(null);
    try {
      const next = await action();
      if (next) setState(next);
      if (done) setNote(done);
    } catch (err) {
      setNote(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card space-y-3">
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <h2 className="section-title">Lembrete diário</h2>
          <p className="text-sm text-wolf">
            {state === 'on'
              ? 'Ligado neste aparelho: às 18h, e às 21h se ainda não tiver estudado.'
              : state === 'denied'
                ? 'Bloqueado nas configurações do navegador.'
                : 'Desligado neste aparelho.'}
          </p>
        </div>
        {state !== 'denied' && (
          <button
            className={`${state === 'on' ? 'btn-blue' : 'btn-primary'} shrink-0 px-4`}
            disabled={busy}
            onClick={() => run(state === 'on' ? disablePush : enablePush)}
          >
            {state === 'on' ? 'Desligar' : 'Ligar'}
          </button>
        )}
      </div>
      {state === 'on' && (
        <button
          className="text-sm text-wolf underline"
          disabled={busy}
          onClick={() => run(async () => void (await api.post('/notifications/test')), 'Enviado. Deve chegar em segundos.')}
        >
          Mandar uma de teste
        </button>
      )}
      {note && <p className="text-xs text-wolf">{note}</p>}
    </section>
  );
}
