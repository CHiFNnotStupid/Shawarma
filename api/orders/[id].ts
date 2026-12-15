import { authenticate } from '../../server/auth.js';
import {
  HttpError,
  parsePositiveIntId,
  readJson,
  withErrorHandling,
} from '../../server/http.js';
import { loadSingleOrder } from '../../server/orders.js';
import { getSupabase } from '../../server/supabase.js';
import {
  buildStatusNotificationText,
  sendTelegramMessage,
} from '../../server/telegram.js';
import { ORDER_STATUSES, type OrderStatus } from '../../server/types.js';

interface UpdateOrderBody {
  status?: unknown;
}

export const GET = withErrorHandling(async (req: Request) => {
  const user = authenticate(req);
  const orderId = parsePositiveIntId(req, 'номер заказа');

  const order = await loadSingleOrder(orderId);
  if (!order || (!user.isAdmin && order.tgUserId !== user.id)) {
    throw new HttpError(404, 'Заказ не найден');
  }

  return Response.json({ order });
});

export const PATCH = withErrorHandling(async (req: Request) => {
  const user = authenticate(req);
  const orderId = parsePositiveIntId(req, 'номер заказа');
  const body = await readJson<UpdateOrderBody>(req);

  const nextStatus = body.status;
  if (
    typeof nextStatus !== 'string' ||
    !ORDER_STATUSES.includes(nextStatus as OrderStatus)
  ) {
    throw new HttpError(400, 'Некорректный статус заказа');
  }

  const existing = await loadSingleOrder(orderId);
  if (!existing || (!user.isAdmin && existing.tgUserId !== user.id)) {
    throw new HttpError(404, 'Заказ не найден');
  }

  if (!user.isAdmin) {
    if (nextStatus !== 'cancelled') {
      throw new HttpError(403, 'Менять статус заказа может только оператор');
    }
    if (existing.status !== 'new') {
      throw new HttpError(409, 'Заказ уже взят в работу и не может быть отменён');
    }
  } else {
    if (existing.status === 'done' || existing.status === 'cancelled') {
      throw new HttpError(409, 'Закрытый заказ нельзя изменить');
    }
  }

  if (existing.status === nextStatus) {
    return Response.json({ order: existing });
  }

  const supabase = getSupabase();
  const { error: updateError } = await supabase
    .from('orders')
    .update({
      status: nextStatus,
      updated_at: new Date().toISOString(),
    })
    .eq('id', orderId);

  if (updateError) {
    console.error('Failed to update order status:', updateError);
    throw new HttpError(500, 'Не удалось обновить статус заказа');
  }

  // Если статус меняет оператор — отправляем уведомление клиенту (не роняем статус при ошибке).
  if (user.isAdmin) {
    const messageText = buildStatusNotificationText(
      orderId,
      nextStatus as OrderStatus,
      existing.deliveryType,
    );

    if (messageText) {
      const notifyRes = await sendTelegramMessage(existing.tgUserId, messageText);
      const { error: notifyErrSave } = await supabase
        .from('orders')
        .update({ notify_error: notifyRes.ok ? null : notifyRes.error })
        .eq('id', orderId);

      if (notifyErrSave) {
        console.error('Failed to save notify_error:', notifyErrSave);
      }
    }
  }

  const updated = await loadSingleOrder(orderId);
  if (!updated) {
    throw new HttpError(500, 'Заказ не найден после обновления');
  }

  return Response.json({ order: updated });
});
