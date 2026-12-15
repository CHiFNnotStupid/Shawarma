import { Link } from 'react-router';
import { fetchOrders } from '../api';
import { Layout } from '../components/Layout';
import { ErrorBox, LoadingBox } from '../components/StateView';
import { StatusBadge } from '../components/StatusBadge';
import { usePolling } from '../hooks/usePolling';
import type { AuthUser } from '../types';

export function OrdersPage({ user }: { user: AuthUser }) {
  const { data, loading, error, reload } = usePolling(() => fetchOrders(), 10000);

  return (
    <Layout user={user}>
      <div className="page-head">
        <h1>Мои заказы</h1>
      </div>

      {loading && <LoadingBox text="Загружаем заказы…" />}
      {!loading && error && <ErrorBox message={error} onRetry={reload} />}

      {!loading && !error && data && data.length === 0 && (
        <div className="state-box">
          <p className="muted">У вас пока нет заказов.</p>
          <Link to="/" className="btn btn-primary">
            Перейти в меню
          </Link>
        </div>
      )}

      {!loading && !error && data && data.length > 0 && (
        <div className="card-list">
          {data.map((order) => (
            <Link key={order.id} to={`/orders/${order.id}`} className="order-card-link">
              <div className="order-card-top">
                <strong>Заказ №{order.id}</strong>
                <StatusBadge status={order.status} deliveryType={order.deliveryType} />
              </div>
              <div className="muted small">
                {new Date(order.createdAt).toLocaleString('ru-RU', {
                  day: '2-digit',
                  month: '2-digit',
                  hour: '2-digit',
                  minute: '2-digit',
                })}{' '}
                · {order.deliveryType === 'delivery' ? 'Доставка' : 'Самовывоз'}
              </div>
              <div className="order-items-preview">
                {order.items.map((i) => `${i.name} × ${i.qty}`).join(', ')}
              </div>
              <div className="order-card-bottom">
                <span className="price-tag">{order.total} ₽</span>
                <span className="link-hint">Подробнее →</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </Layout>
  );
}
