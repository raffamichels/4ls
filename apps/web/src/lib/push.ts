import { api } from '../services/api';

/**
 * Lembrete diario: liga e desliga a notificacao push deste aparelho.
 *
 * A inscricao e por aparelho (por navegador), nao por conta: o celular e o
 * computador se inscrevem separado. A API guarda as duas e avisa as duas.
 */

export type PushState = 'unsupported' | 'denied' | 'off' | 'on';

export function pushSupported(): boolean {
  return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
}

async function registration(): Promise<ServiceWorkerRegistration> {
  // O service worker e registrado no boot (lib/pwa.ts); aqui so espera ficar pronto.
  return navigator.serviceWorker.ready;
}

export async function pushState(): Promise<PushState> {
  if (!pushSupported()) return 'unsupported';
  if (Notification.permission === 'denied') return 'denied';
  const sub = await (await registration()).pushManager.getSubscription();
  if (!sub) return 'off';
  // O navegador pode ter a inscricao e a API nao (banco limpo, outra conta):
  // so conta como ligado se os dois lados concordam.
  const { data } = await api.get<{ subscribed: boolean }>('/notifications/status', {
    params: { endpoint: sub.endpoint },
  });
  return data.subscribed ? 'on' : 'off';
}

/** Pede permissao, inscreve o aparelho e manda uma notificacao de teste. */
export async function enablePush(): Promise<PushState> {
  if (!pushSupported()) return 'unsupported';

  const permission = await Notification.requestPermission();
  if (permission !== 'granted') return permission === 'denied' ? 'denied' : 'off';

  const { data } = await api.get<{ publicKey: string | null }>('/notifications/public-key');
  if (!data.publicKey) throw new Error('As notificações ainda não foram configuradas na API.');

  const reg = await registration();
  const options = { userVisibleOnly: true, applicationServerKey: base64UrlToBytes(data.publicKey.trim()) };
  let sub: PushSubscription;
  try {
    sub = (await reg.pushManager.getSubscription()) ?? (await subscribeWithRetry(reg, options));
  } catch (err) {
    // Erro do proprio navegador (servico de push), nao da API. "push service
    // error" e o navegador sem conseguir falar com o servidor de push dele:
    // rede que bloqueia (Wi-Fi, VPN, DNS com bloqueador), Play Services parado,
    // ou falha passageira.
    const detail = (err as Error).message || (err as Error).name;
    throw new Error(
      /push service/i.test(detail)
        ? 'O navegador não conseguiu falar com o serviço de notificações do Google. Tente de novo no 4G, com VPN e bloqueador de anúncios desligados. Se continuar, reinicie o celular.'
        : `O navegador recusou a inscrição: ${detail}`,
    );
  }

  const json = sub.toJSON();
  await api.post('/notifications/subscribe', { endpoint: json.endpoint, keys: json.keys });
  // A prova de que o caminho inteiro funciona e a notificacao chegar agora,
  // e nao as 18h de amanha.
  await api.post('/notifications/test');
  return 'on';
}

/** O servico de push falha de vez em quando sem motivo: uma segunda tentativa resolve a maioria. */
async function subscribeWithRetry(
  reg: ServiceWorkerRegistration,
  options: PushSubscriptionOptionsInit,
): Promise<PushSubscription> {
  try {
    return await reg.pushManager.subscribe(options);
  } catch {
    await new Promise((resolve) => setTimeout(resolve, 1500));
    return reg.pushManager.subscribe(options);
  }
}

export async function disablePush(): Promise<PushState> {
  if (!pushSupported()) return 'unsupported';
  const sub = await (await registration()).pushManager.getSubscription();
  if (sub) {
    await api.delete('/notifications/subscribe', { data: { endpoint: sub.endpoint } });
    await sub.unsubscribe();
  }
  return 'off';
}

function base64UrlToBytes(value: string): Uint8Array<ArrayBuffer> {
  const padded = (value + '='.repeat((4 - (value.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(padded);
  const bytes = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes;
}
