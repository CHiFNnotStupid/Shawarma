import { authenticate } from '../../server/auth.js';
import { HttpError, readJson, withErrorHandling } from '../../server/http.js';
import { loadOrdersWithItems, loadSingleOrder } from '../../server/orders.js';
import { getSupabase } from '../../server/supabase.js';
import { ORDER_STATUSES, type OrderRow, type OrderStatus } from '../../server/types.js';

const ACTIVE_STATUSES: readonly OrderStatus[] = [
  'new',
  'accepted',
  'cooking',
  'delivering',
];

interface CreateOrderBody {
  items?: unknown;
  deliveryType?: unknown;
  address?: unknown;
  phone?: unknown;
  comment?: unknown;
}

export const GET = withErrorHandling(async (req: Request) => {
  const user = authenticate(req);
  const url = new URL(req.url);
  const scope = url.searchParams.get('scope');
  const statusFilter = url.searchParams.get('status');

  if (scope === 'all' && !user.isAdmin) {
    throw new HttpError(403, 'Доступ ко всем заказам разрешён только оператору');
  }

  const supabase = getSupabase();
  let query = supabase
    .from('orders')
    .select(
      'id, tg_user_id, customer_name, phone, delivery_type, address, comment, status, total, notify_error, created_at, updated_at',
    )
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
    .limit(100);

  if (scope !== 'all') {
    query = query.eq('tg_user_id', user.id);
  }

  if (statusFilter === 'active') {
    query = query.in('status', [...ACTIVE_STATUSES]);
  } else if (statusFilter && statusFilter !== 'all') {
    if (!ORDER_STATUSES.includes(statusFilter as OrderStatus)) {
      throw new HttpError(400, 'Неизвестный фильтр статуса');
    }
    query = query.eq('status', statusFilter);
  }

  const { data, error } = await query;
  if (error) {
    console.error('Failed to fetch orders:', error);
    throw new HttpError(500, 'Не удалось загрузить заказы');
  }

  const orders = await loadOrdersWithItems((data ?? []) as OrderRow[]);
  return Response.json({ orders });
});

export const POST = withErrorHandling(async (req: Request) => {
  const user = authenticate(req);
  const body = await readJson<CreateOrderBody>(req);

  if (!Array.isArray(body.items) || body.items.length === 0) {
    throw new HttpError(400, 'Корзина пуста');
  }
  if (body.items.length > 30) {
    throw new HttpError(400, 'Слишком много позиций в одном заказе (максимум 30)');
  }

  const mergedItems = new Map<number, number>();
  for (const rawItem of body.items) {
    if (!rawItem || typeof rawItem !== 'object') {
      throw new HttpError(400, 'Некорректная позиция в заказе');
    }
    const candidate = rawItem as { itemId?: unknown; qty?: unknown };
    const itemId = Number(candidate.itemId);
    const qty = Number(candidate.qty);

    if (!Number.isInteger(itemId) || itemId <= 0) {
      throw new HttpError(400, 'Некорректный ID блюда');
    }
    if (!Number.isInteger(qty) || qty < 1 || qty > 50) {
      throw new HttpError(400, 'Количество каждого блюда должно быть от 1 до 50');
    }

    const totalQty = (mergedItems.get(itemId) ?? 0) + qty;
    if (totalQty > 50) {
      throw new HttpError(400, 'Количество одного блюда не должно превышать 50');
    }
    mergedItems.set(itemId, totalQty);
  }

  const deliveryType = body.deliveryType;
  if (deliveryType !== 'delivery' && deliveryType !== 'pickup') {
    throw new HttpError(400, 'Выберите способ получения: доставка или самовывоз');
  }

  let address = '';
  if (deliveryType === 'delivery') {
    if (typeof body.address !== 'string' || body.address.trim().length < 5) {
      throw new HttpError(400, 'Укажите адрес доставки (минимум 5 символов)');
    }
    address = body.address.trim();
    if (address.length > 300) {
      throw new HttpError(400, 'Адрес слишком длинный (максимум 300 символов)');
    }
  }

  const rawPhone = typeof body.phone === 'string' ? body.phone : '';
  const phone = rawPhone.replace(/[^\d+]/g, '');
  if (!/^\+?\d{10,15}$/.test(phone)) {
    throw new HttpError(400, 'Укажите корректный номер телефона (10–15 цифр)');
  }

  let comment = '';
  if (body.comment !== undefined && body.comment !== null) {
    if (typeof body.comment !== 'string') {
      throw new HttpError(400, 'Некорректный комментарий');
    }
    comment = body.comment.trim();
    if (comment.length > 500) {
      throw new HttpError(400, 'Комментарий слишком длинный (максимум 500 символов)');
    }
  }

  const itemsPayload = Array.from(mergedItems.entries()).map(([itemId, qty]) => ({
    itemId,
    qty,
  }));

  const supabase = getSupabase();
  const { data: orderIdData, error: rpcError } = await supabase.rpc('create_order', {
    p_tg_user_id: user.id,
    p_customer_name: user.firstName,
    p_phone: phone,
    p_delivery_type: deliveryType,
    p_address: address,
    p_comment: comment,
    p_items: itemsPayload,
  });

  if (rpcError) {
    const msg = rpcError.message ?? '';
    if (msg.startsWith('CONFLICT:')) {
      throw new HttpError(409, msg.slice('CONFLICT:'.length));
    }
    if (msg.startsWith('BAD_REQUEST:')) {
      throw new HttpError(400, msg.slice('BAD_REQUEST:'.length));
    }
    console.error('create_order RPC failed:', rpcError);
    throw new HttpError(500, 'Не удалось оформить заказ');
  }

  const orderId = Number(orderIdData);
  const order = await loadSingleOrder(orderId);
  if (!order) {
    throw new HttpError(500, 'Заказ создан, но не найден при чтении');
  }

  return Response.json({ order }, { status: 201 });
});
