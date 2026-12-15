import { authHeader } from './telegram';
import type {
  AuthUser,
  Category,
  DeliveryType,
  MenuItem,
  Order,
  OrderStatus,
} from './types';

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  const auth = authHeader();
  if (auth) {
    headers.set('Authorization', auth);
  }
  if (init?.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(path, {
    ...init,
    headers,
  });

  const payload = (await res.json().catch(() => null)) as
    | (T & { error?: string })
    | { error?: string }
    | null;

  if (!res.ok) {
    const msg =
      payload && typeof payload === 'object' && 'error' in payload && payload.error
        ? payload.error
        : `Ошибка сервера (${res.status})`;
    throw new ApiError(res.status, msg);
  }

  return payload as T;
}

export async function fetchMe(): Promise<AuthUser> {
  const data = await apiFetch<{ user: AuthUser }>('/api/me');
  return data.user;
}

export async function fetchMenu(all = false): Promise<{
  categories: Category[];
  items: MenuItem[];
}> {
  const qs = all ? '?all=1' : '';
  return apiFetch<{ categories: Category[]; items: MenuItem[] }>(`/api/menu${qs}`);
}

export async function fetchOrders(params?: {
  scope?: 'all';
  status?: string;
}): Promise<Order[]> {
  const search = new URLSearchParams();
  if (params?.scope) search.set('scope', params.scope);
  if (params?.status) search.set('status', params.status);
  const qs = search.toString();
  const data = await apiFetch<{ orders: Order[] }>(`/api/orders${qs ? `?${qs}` : ''}`);
  return data.orders;
}

export async function fetchOrder(id: number): Promise<Order> {
  const data = await apiFetch<{ order: Order }>(`/api/orders/${id}`);
  return data.order;
}

export async function createOrder(input: {
  items: { itemId: number; qty: number }[];
  deliveryType: DeliveryType;
  address?: string;
  phone: string;
  comment?: string;
}): Promise<Order> {
  const data = await apiFetch<{ order: Order }>('/api/orders', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return data.order;
}

export async function updateOrderStatus(id: number, status: OrderStatus): Promise<Order> {
  const data = await apiFetch<{ order: Order }>(`/api/orders/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
  return data.order;
}

export async function createCategory(input: {
  name: string;
  sort?: number;
}): Promise<Category> {
  const data = await apiFetch<{ category: Category }>('/api/admin/categories', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return data.category;
}

export async function updateCategory(
  id: number,
  input: { name?: string; sort?: number; isHidden?: boolean },
): Promise<Category> {
  const data = await apiFetch<{ category: Category }>(`/api/admin/categories/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
  return data.category;
}

export async function createMenuItem(input: {
  categoryId: number;
  name: string;
  price: number;
  description?: string;
  photoUrl?: string;
  isAvailable?: boolean;
  isHidden?: boolean;
  sort?: number;
}): Promise<MenuItem> {
  const data = await apiFetch<{ item: MenuItem }>('/api/admin/items', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return data.item;
}

export async function updateMenuItem(
  id: number,
  input: {
    categoryId?: number;
    name?: string;
    price?: number;
    description?: string;
    photoUrl?: string;
    isAvailable?: boolean;
    isHidden?: boolean;
    sort?: number;
  },
): Promise<MenuItem> {
  const data = await apiFetch<{ item: MenuItem }>(`/api/admin/items/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
  return data.item;
}
