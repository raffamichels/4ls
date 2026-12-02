import 'reflect-metadata';
import { ValidationPipe } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { SubscribeDto } from './notifications.controller';

// O mesmo pipe global da API (bootstrap.ts).
const pipe = new ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: true });

describe('inscricao de push', () => {
  it('aceita o formato exato do PushSubscription.toJSON() do Chrome', async () => {
    // O toJSON() traz expirationTime: null. Recusar isso derrubava a ativacao
    // do lembrete no celular.
    const body = {
      endpoint: 'https://fcm.googleapis.com/fcm/send/abc:APA91bExemplo',
      expirationTime: null,
      keys: { p256dh: 'BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA', auth: 'tBHItJI5svbpez7KI4CCXg' },
    };
    await expect(pipe.transform(body, { type: 'body', metatype: SubscribeDto })).resolves.toBeDefined();
  });

  it('recusa endpoint que nao e https', async () => {
    const body = { endpoint: 'http://exemplo.com/x', keys: { p256dh: 'a', auth: 'b' } };
    await expect(pipe.transform(body, { type: 'body', metatype: SubscribeDto })).rejects.toBeDefined();
  });
});
