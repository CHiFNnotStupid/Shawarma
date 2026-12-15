export type OrderStatus =
  | 'new'
  | 'accepted'
  | 'cooking'
  | 'delivering'
  | 'done'
  | 'cancelled';

export type DeliveryType = 'delivery' | 'pickup';

export interface AuthUser {
  id: number;
  firstName: string;
  username?: string;
  isAdmin: boolean;
}

export interface Category {
  id: number;
  name: string;
  sort: number;
  isHidden: boolean;
}

export interface MenuItem {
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

export interface OrderItem {
  id: number;
  orderId: number;
  itemId: number;
  name: string;
  price: number;
  qty: number;
}

export interface Order {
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
  items: OrderItem[];
}

export function getStatusLabel(status: OrderStatus, deliveryType?: DeliveryType): string {
  switch (status) {
    case 'new':
      return 'Новый';
    case 'accepted':
      return 'Принят';
    case 'cooking':
      return 'Готовится';
    case 'delivering':
      return deliveryType === 'pickup' ? 'Готов к выдаче' : 'В пути';
    case 'done':
      return 'Доставлен';
    case 'cancelled':
      return 'Отменён';
  }
}

export function isTerminalStatus(status: OrderStatus): boolean {
  return status === 'done' || status === 'cancelled';
}
