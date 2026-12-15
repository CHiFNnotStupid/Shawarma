import { useState } from 'react';
import { useParams } from 'react-router';
import { fetchOrder, updateOrderStatus } from '../api';
import { Layout } from '../components/Layout';
import { ErrorBox, LoadingBox } from '../components/StateView';
import { StatusBadge } from '../components/StatusBadge';
import { useBackButton } from '../components/useBackButton';
import { usePolling } from '../hooks/usePolling';
import { hapticNotify, showTgAlert, showTgConfirm } from '../telegram';
import {
  getStatusLabel,
  isTerminalStatus,
  type AuthUser,
  type OrderStatus,
} from '../types';

const FLOW_STEPS: readonly OrderStatus[] = [
  'new',
  'accepted',
  'cooking',
  'delivering',
  'done',
];

export function OrderDetailPage({ user }: { user: AuthUser }) {
  useBackButton('/orders');
  const { id } = useParams();
  const orderId = Number(id);

  const [cancelling, setCancelling] = useState(false);

  const { data: order, loading, error, reload } = usePolling(
    () => fetchOrder(orderId),
    5000,
    [orderId],
    (next) => !isTerminalStatus(next.status),
  );

  async function handleCancel() {
    if (!order || cancelling) return;
    const ok = await showTgConfirm(`Отменить заказ №${order.id}?`);
    if (!ok) return;

    setCancelling(true);
    try {
      await updateOrderStatus(order.id, 'cancelled');
      hapticNotify('warning');
      await reload();
    } catch (err) {
      showTgAlert(err instanceof Error ? err.message : 'Не удалось отменить заказ');
    } finally {
      setCancelling(false);
    }
  }

  const currentStepIdx = order ? FLOW_STEPS.indexOf(order.status) : -1;

  return (
    <Layout user={user} showTabs={false} backTitle="К заказам">
      {loading && <LoadingBox text="Загружаем заказ…" />}
      {!loading && error && <ErrorBox message={error} onRetry={reload} />}

      {!loading && !error && order && (
        <div className="order-detail">
          <div className="order-card-top">
            <h1>Заказ №{order.id}</h1>
            <StatusBadge status={order.status} deliveryType={order.deliveryType} />
          </div>

          <p className="muted small">
            Оформлен{' '}
            {new Date(order.createdAt).toLocaleString('ru-RU', {
              day: '2-digit',
              month: '2-digit',
              hour: '2-digit',
              minute: '2-digit',
            })}
          </p>

          {order.status !== 'cancelled' && (
            <ol className="status-timeline" aria-label="Этапы заказа">
              {FLOW_STEPS.map((step, idx) => {
                const done = currentStepIdx >= idx;
                const current = currentStepIdx === idx;
                return (
                  <li
                    key={step}
                    className={`timeline-step ${done ? 'done' : ''} ${current ? 'current' : ''}`}
                  >
                    <span className="dot" />
                    <span>{getStatusLabel(step, order.deliveryType)}</span>
                  </li>
                );
              })}
            </ol>
          )}

          <section className="form-card">
            <h2 className="section-title">Состав заказа</h2>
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
              <span>Итого (оплата при получении)</span>
              <strong>{order.total} ₽</strong>
            </div>
          </section>

          <section className="form-card">
            <h2 className="section-title">Детали получения</h2>
            <dl className="kv-list">
              <dt>Способ</dt>
              <dd>{order.deliveryType === 'delivery' ? 'Доставка' : 'Самовывоз'}</dd>
              {order.deliveryType === 'delivery' && (
                <>
                  <dt>Адрес</dt>
                  <dd>{order.address}</dd>
                </>
              )}
              <dt>Телефон</dt>
              <dd>{order.phone}</dd>
              {order.comment && (
                <>
                  <dt>Комментарий</dt>
                  <dd>{order.comment}</dd>
                </>
              )}
            </dl>
          </section>

          {order.status === 'new' && order.tgUserId === user.id && (
            <button
              type="button"
              className="btn btn-danger full-width"
              disabled={cancelling}
              onClick={() => void handleCancel()}
            >
              {cancelling ? 'Отменяем…' : 'Отменить заказ'}
            </button>
          )}

          {!isTerminalStatus(order.status) && (
            <p className="muted small center">
              Статус обновляется автоматически каждые 5 секунд
            </p>
          )}
        </div>
      )}
    </Layout>
  );
}
