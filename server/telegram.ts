import type { DeliveryType, OrderStatus } from './types.js';

export interface SendMessageResult {
  ok: boolean;
  error: string | null;
}

export function buildStatusNotificationText(
  orderId: number,
  status: OrderStatus,
  deliveryType: DeliveryType,
): string | null {
  switch (status) {
    case 'accepted':
      return `✅ Заказ №${orderId} принят в работу!`;
    case 'cooking':
      return `🌯 Заказ №${orderId} уже готовится на вертеле!`;
    case 'delivering':
      return deliveryType === 'pickup'
        ? `🛍 Заказ №${orderId} готов к выдаче! Ждём вас.`
        : `🛵 Заказ №${orderId} передан курьеру и уже в пути!`;
    case 'done':
      return `🎉 Заказ №${orderId} доставлен. Приятного аппетита!`;
    case 'cancelled':
      return `❌ Заказ №${orderId} отменён.`;
    case 'new':
      return null;
  }
}

export async function sendTelegramMessage(
  chatId: number,
  text: string,
): Promise<SendMessageResult> {
  const botToken = process.env.BOT_TOKEN?.trim();
  if (!botToken) {
    return { ok: false, error: 'BOT_TOKEN не задан на сервере' };
  }

  try {
    const res = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text,
      }),
      signal: AbortSignal.timeout(5000),
    });

    const body = (await res.json().catch(() => null)) as {
      ok?: boolean;
      description?: string;
    } | null;

    if (!res.ok || !body?.ok) {
      return {
        ok: false,
        error: body?.description || `Telegram API вернул HTTP ${res.status}`,
      };
    }

    return { ok: true, error: null };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Ошибка сети при обращении к Telegram';
    return { ok: false, error: message };
  }
}
