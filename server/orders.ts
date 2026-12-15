import { HttpError } from './http.js';
import { getSupabase } from './supabase.js';
import {
  mapOrder,
  mapOrderItem,
  type OrderDto,
  type OrderItemDto,
  type OrderItemRow,
  type OrderRow,
} from './types.js';

export async function loadOrdersWithItems(rows: OrderRow[]): Promise<OrderDto[]> {
  if (rows.length === 0) return [];

  const supabase = getSupabase();
  const orderIds = rows.map((r) => r.id);

  const { data: itemsData, error } = await supabase
    .from('order_items')
    .select('id, order_id, item_id, name, price, qty')
    .in('order_id', orderIds)
    .order('id', { ascending: true });

  if (error) {
    console.error('Failed to load order_items:', error);
    throw new HttpError(500, 'Не удалось загрузить позиции заказов');
  }

  const byOrder = new Map<number, OrderItemDto[]>();
  for (const raw of (itemsData ?? []) as OrderItemRow[]) {
    const item = mapOrderItem(raw);
    const list = byOrder.get(item.orderId) ?? [];
    list.push(item);
    byOrder.set(item.orderId, list);
  }

  return rows.map((row) => mapOrder(row, byOrder.get(row.id) ?? []));
}

export async function loadSingleOrder(orderId: number): Promise<OrderDto | null> {
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from('orders')
    .select(
      'id, tg_user_id, customer_name, phone, delivery_type, address, comment, status, total, notify_error, created_at, updated_at',
    )
    .eq('id', orderId)
    .maybeSingle();

  if (error) {
    console.error('Failed to load order:', error);
    throw new HttpError(500, 'Не удалось загрузить заказ');
  }
  if (!data) return null;

  const [order] = await loadOrdersWithItems([data as OrderRow]);
  return order ?? null;
}

export function normalizePhotoUrl(raw: unknown): string {
  if (raw === undefined || raw === null) return '';
  if (typeof raw !== 'string') {
    throw new HttpError(400, 'Некорректная ссылка на фото');
  }
  const trimmed = raw.trim();
  if (!trimmed) return '';

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new HttpError(400, 'Ссылка на фото должна быть корректным URL');
  }
  if (parsed.protocol !== 'https:') {
    throw new HttpError(400, 'Ссылка на фото должна начинаться с https://');
  }
  if (trimmed.length > 500) {
    throw new HttpError(400, 'Ссылка на фото слишком длинная');
  }
  return trimmed;
}
