import { useMemo } from 'react';
import { useNavigate, useParams } from 'react-router';
import { fetchMenu } from '../api';
import { Layout } from '../components/Layout';
import { MainButton } from '../components/MainButton';
import { MenuPhoto } from '../components/MenuPhoto';
import { ErrorBox, LoadingBox } from '../components/StateView';
import { useBackButton } from '../components/useBackButton';
import { useCart } from '../context/CartContext';
import { usePolling } from '../hooks/usePolling';
import type { AuthUser } from '../types';

export function ItemPage({ user }: { user: AuthUser }) {
  useBackButton('/');
  const { id } = useParams();
  const navigate = useNavigate();
  const itemId = Number(id);
  const { items: cart, addItem, removeItem } = useCart();

  const { data, loading, error, reload } = usePolling(() => fetchMenu(false), null);

  const item = useMemo(
    () => data?.items.find((x) => x.id === itemId) ?? null,
    [data, itemId],
  );

  const qty = cart[itemId] ?? 0;

  return (
    <Layout user={user} showTabs={false} backTitle="К меню">
      {loading && <LoadingBox text="Загружаем блюдо…" />}
      {!loading && error && <ErrorBox message={error} onRetry={reload} />}
      {!loading && !error && !item && (
        <ErrorBox message="Блюдо не найдено" onRetry={() => navigate('/')} />
      )}

      {!loading && !error && item && (
        <div className="item-detail">
          <MenuPhoto src={item.photoUrl} alt={item.name} className="item-detail-photo" />
          <div className="item-detail-body">
            <div className="item-detail-head">
              <h1>{item.name}</h1>
              <span className="price-lg">{item.price} ₽</span>
            </div>

            {!item.isAvailable && (
              <div className="alert-banner">Сейчас нет в наличии</div>
            )}

            <p className="item-detail-desc">
              {item.description || 'Классический рецепт с пылу с жару.'}
            </p>

            {item.isAvailable && (
              <div className="item-detail-qty-row">
                <span className="muted">Количество:</span>
                <div className="qty-stepper">
                  <button
                    type="button"
                    className="qty-btn"
                    disabled={qty === 0}
                    onClick={() => removeItem(item.id)}
                  >
                    −
                  </button>
                  <span className="qty-val">{qty}</span>
                  <button
                    type="button"
                    className="qty-btn"
                    onClick={() => addItem(item.id)}
                  >
                    +
                  </button>
                </div>
              </div>
            )}
          </div>

          {item.isAvailable ? (
            <MainButton
              text={
                qty === 0
                  ? `Добавить в корзину · ${item.price} ₽`
                  : `В корзине (${qty}) · К заказу (${item.price * qty} ₽)`
              }
              onClick={() => {
                if (qty === 0) {
                  addItem(item.id);
                } else {
                  navigate('/cart');
                }
              }}
            />
          ) : (
            <MainButton text="Нет в наличии" disabled onClick={() => {}} />
          )}
        </div>
      )}
    </Layout>
  );
}
