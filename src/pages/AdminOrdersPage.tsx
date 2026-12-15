import { useState } from 'react';
import { Link } from 'react-router';
import { fetchOrders, updateOrderStatus } from '../api';
import { Layout } from '../components/Layout';
import { ErrorBox, LoadingBox } from '../components/StateView';
import { StatusBadge } from '../components/StatusBadge';
import { usePolling } from '../hooks/usePolling';
import { hapticImpact, showTgAlert, showTgConfirm } from '../telegram';
import {
  isTerminalStatus,
  type AuthUser,
  type DeliveryType,
  type Order,
  type OrderStatus,
} from '../types';

const STATUS_FILTERS: { key: string; label: string }[] = [
  { key: 'active', label: 'Активные' },
  { key: 'all', label: 'Все' },
  { key: 'new', label: 'Новые' },
  { key: 'accepted', label: 'Приняты' },
  { key: 'cooking', label: 'Готовятся' },
  { key: 'delivering', label: 'В пути' },
  { key: 'done', label: 'Доставлены' },
  { key: 'cancelled', label: 'Отменены' },
];

function nextStatusInfo(
  current: OrderStatus,
  deliveryType: DeliveryType,
): { next: OrderStatus; label: string } | null {
  switch (current) {
    case 'new':
      return { next: 'accepted', label: '→ Принять' };
    case 'accepted':
      return { next: 'cooking', label: '→ Готовить' };
    case 'cooking':
      return {
        next: 'delivering',
        label: deliveryType === 'pickup' ? '→ Готов к выдаче' : '→ В путь',
      };
    case 'delivering':
      return { next: 'done', label: '→ Доставлен' };
    case 'done':
    case 'cancelled':
      return null;
  }
}

export function AdminOrdersPage({ user }: { user: AuthUser }) {
  const [filter, setFilter] = useState('active');
  const [busyOrderId, setBusyOrderId] = useState<number | null>(null);

  const { data: orders, loading, error, reload } = usePolling(
    () => fetchOrders({ scope: 'all', status: filter }),
    5000,
    [filter],
  );

  async function handleStatusChange(order: Order, nextStatus: OrderStatus) {
    if (busyOrderId !== null) return;
    if (nextStatus === 'cancelled') {
      const ok = await showTgConfirm(`Отменить заказ №${order.id}?`);
      if (!ok) return;
    }

    setBusyOrderId(order.id);
    try {
      hapticImpact('medium');
      await updateOrderStatus(order.id, nextStatus);
      await reload();
    } catch (err) {
      showTgAlert(err instanceof Error ? err.message : 'Не удалось обновить статус');
    } finally {
      setBusyOrderId(null);
    }
  }

  return (
    <Layout user={user}>
      <div className="page-head">
        <h1>Заказы</h1>
        <Link to="/admin/menu" className="btn btn-secondary btn-sm">
          Редактор меню
        </Link>
      </div>

      <div className="chips-row" role="tablist" aria-label="Фильтр заказов">
        {STATUS_FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            className={`chip ${filter === f.key ? 'active' : ''}`}
            onClick={() => setFilter(f.key)}
          >
            {f.label}
          </button>
        ))}
      </div>

      {loading && <LoadingBox text="Загружаем ленту заказов…" />}
      {!loading && error && <ErrorBox message={error} onRetry={reload} />}

      {!loading && !error && orders && orders.length === 0 && (
        <div className="state-box">
          <p className="muted">Заказов в этом фильтре пока нет.</p>
        </div>
      )}

      {!loading && !error && orders && orders.length > 0 && (
        <div className="card-list">
          {orders.map((order) => {
            const nextAction = nextStatusInfo(order.status, order.deliveryType);
            const busy = busyOrderId === order.id;

            return (
              <article key={order.id} className="admin-order-card">
                <div className="order-card-top">
                  <div>
                    <strong>Заказ №{order.id}</strong>{' '}
                    <span className="muted small">
                      {new Date(order.createdAt).toLocaleTimeString('ru-RU', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                  <StatusBadge status={order.status} deliveryType={order.deliveryType} />
                </div>

                <div className="admin-customer-row">
                  <span>{order.customerName}</span>
                  <a href={`tel:${order.phone}`} className="phone-link">
                    {order.phone}
                  </a>
                </div>

                <div className="muted small">
                  {order.deliveryType === 'delivery'
                    ? `Доставка: ${order.address}`
                    : 'Самовывоз'}
                </div>

                {order.comment && (
                  <div className="comment-box">Комментарий: {order.comment}</div>
                )}

                <ul className="plain-list">
                  {order.items.map((item) => (
                    <li key={item.id} className="order-item-row">
                      <span>
                        {item.name} × {item.qty}
                      </span>
                      <span>{item.price * item.qty} ₽</span>
                    </li>
                  ))}
                </ul>

                <div className="summary-row">
                  <span>Итого</span>
                  <strong>{order.total} ₽</strong>
                </div>

                {order.notifyError && (
                  <div className="warn-banner">
                    Бот не доставил уведомление ({order.notifyError}) — при необходимости
                    позвоните клиенту.
                  </div>
                )}

                {!isTerminalStatus(order.status) && (
                  <div className="admin-actions">
                    {nextAction && (
                      <button
                        type="button"
                        className="btn btn-primary"
                        disabled={busy}
                        onClick={() => void handleStatusChange(order, nextAction.next)}
                      >
                        {busy ? 'Сохраняем…' : nextAction.label}
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn-danger"
                      disabled={busy}
                      onClick={() => void handleStatusChange(order, 'cancelled')}
                    >
                      Отменить
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </Layout>
  );
}
