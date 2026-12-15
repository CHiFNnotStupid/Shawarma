export type OrderStatus =
  | 'new'
  | 'accepted'
  | 'cooking'
  | 'delivering'
  | 'done'
  | 'cancelled';

export type DeliveryType = 'delivery' | 'pickup';

export const ORDER_STATUSES: readonly OrderStatus[] = [
  'new',
  'accepted',
  'cooking',
  'delivering',
  'done',
  'cancelled',
] as const;

export interface AuthUser {
  id: number;
  firstName: string;
  username?: string;
  isAdmin: boolean;
}

export interface CategoryDto {
  id: number;
  name: string;
  sort: number;
  isHidden: boolean;
}

export interface MenuItemDto {
  id: number;
  categoryId: number;
  name: string;
  description: string;
  photoUrl: string;
  price: number;
  isAvailable: boolean;
  isHidden: boolean;
  sort: number;
}

export interface OrderItemDto {
  id: number;
  orderId: number;
  itemId: number;
  name: string;
  price: number;
  qty: number;
}

export interface OrderDto {
  id: number;
  tgUserId: number;
  customerName: string;
  phone: string;
  deliveryType: DeliveryType;
  address: string;
  comment: string;
  status: OrderStatus;
  total: number;
  notifyError: string | null;
  createdAt: string;
  updatedAt: string;
  items: OrderItemDto[];
}

export interface CategoryRow {
  id: number;
  name: string;
  sort: number;
  is_hidden: boolean;
}

export interface MenuItemRow {
  id: number;
  category_id: number;
  name: string;
  description: string;
  photo_url: string;
  price: number;
  is_available: boolean;
  is_hidden: boolean;
  sort: number;
}

export interface OrderRow {
  id: number;
  tg_user_id: number | string;
  customer_name: string;
  phone: string;
  delivery_type: DeliveryType;
  address: string;
  comment: string;
  status: OrderStatus;
  total: number;
  notify_error: string | null;
  created_at: string;
  updated_at: string;
}

export interface OrderItemRow {
  id: number;
  order_id: number;
  item_id: number;
  name: string;
  price: number;
  qty: number;
}

export function mapCategory(row: CategoryRow): CategoryDto {
  return {
    id: row.id,
    name: row.name,
    sort: row.sort,
    isHidden: row.is_hidden,
  };
}

export function mapMenuItem(row: MenuItemRow): MenuItemDto {
  return {
    id: row.id,
    categoryId: row.category_id,
    name: row.name,
    description: row.description,
    photoUrl: row.photo_url,
    price: row.price,
    isAvailable: row.is_available,
    isHidden: row.is_hidden,
    sort: row.sort,
  };
}

export function mapOrderItem(row: OrderItemRow): OrderItemDto {
  return {
    id: row.id,
    orderId: row.order_id,
    itemId: row.item_id,
    name: row.name,
    price: row.price,
    qty: row.qty,
  };
}

export function mapOrder(row: OrderRow, items: OrderItemDto[] = []): OrderDto {
  return {
    id: row.id,
    tgUserId: Number(row.tg_user_id),
    customerName: row.customer_name,
    phone: row.phone,
    deliveryType: row.delivery_type,
    address: row.address,
    comment: row.comment,
    status: row.status,
    total: row.total,
    notifyError: row.notify_error,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    items,
  };
}
