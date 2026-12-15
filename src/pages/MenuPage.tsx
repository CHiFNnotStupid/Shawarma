import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { fetchMenu } from '../api';
import { Layout } from '../components/Layout';
import { MainButton } from '../components/MainButton';
import { MenuPhoto } from '../components/MenuPhoto';
import { ErrorBox, LoadingBox } from '../components/StateView';
import { useCart } from '../context/CartContext';
import { usePolling } from '../hooks/usePolling';
import type { AuthUser, MenuItem } from '../types';

export function MenuPage({ user }: { user: AuthUser }) {
  const navigate = useNavigate();
  const { items: cart, totalQty, addItem, removeItem, pruneInvalid } = useCart();
  const [selectedCat, setSelectedCat] = useState<number | 'all'>('all');

  const { data, loading, error, reload } = usePolling(() => fetchMenu(false), null);

  useEffect(() => {
    if (!data) return;
    pruneInvalid(new Set(data.items.map((item) => item.id)));
  }, [data, pruneInvalid]);

  const itemById = useMemo(() => {
    const map = new Map<number, MenuItem>();
    if (!data) return map;
    for (const item of data.items) {
      map.set(item.id, item);
    }
    return map;
  }, [data]);

  const cartTotal = useMemo(() => {
    let sum = 0;
    for (const [idStr, qty] of Object.entries(cart)) {
      const item = itemById.get(Number(idStr));
      if (item && item.isAvailable) {
        sum += item.price * qty;
      }
    }
    return sum;
  }, [cart, itemById]);

  const visibleCategories = useMemo(() => {
    if (!data) return [];
    const nonEmpty = data.categories.filter((c) =>
      data.items.some((item) => item.categoryId === c.id),
    );
    if (selectedCat === 'all') return nonEmpty;
    return nonEmpty.filter((c) => c.id === selectedCat);
  }, [data, selectedCat]);

  return (
    <Layout user={user}>
      {loading && <LoadingBox text="Загружаем меню…" />}
      {!loading && error && <ErrorBox message={error} onRetry={reload} />}

      {!loading && !error && data && (
        <>
          {data.categories.length > 1 && (
            <div className="chips-row" role="tablist" aria-label="Категории">
              <button
                type="button"
                className={`chip ${selectedCat === 'all' ? 'active' : ''}`}
                onClick={() => setSelectedCat('all')}
              >
                Все
              </button>
              {data.categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  className={`chip ${selectedCat === cat.id ? 'active' : ''}`}
                  onClick={() => setSelectedCat(cat.id)}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          )}

          {visibleCategories.length === 0 ? (
            <div className="state-box">
              <p className="muted">Меню пока пустое. Загляните чуть позже!</p>
            </div>
          ) : (
            visibleCategories.map((cat) => {
              const catItems = data.items.filter((i) => i.categoryId === cat.id);
              return (
                <section key={cat.id} className="menu-section">
                  <h2 className="section-title">{cat.name}</h2>
                  <div className="menu-grid">
                    {catItems.map((item) => {
                      const qty = cart[item.id] ?? 0;
                      return (
                        <article
                          key={item.id}
                          className={`menu-card ${!item.isAvailable ? 'unavailable' : ''}`}
                        >
                          <Link to={`/item/${item.id}`} className="menu-card-link">
                            <MenuPhoto src={item.photoUrl} alt={item.name} />
                            <div className="menu-card-body">
                              <div className="menu-card-title">{item.name}</div>
                              {item.description && (
                                <p className="menu-card-desc">{item.description}</p>
                              )}
                            </div>
                          </Link>

                          <div className="menu-card-footer">
                            <span className="price-tag">{item.price} ₽</span>
                            {!item.isAvailable ? (
                              <span className="sold-out-badge">Нет в наличии</span>
                            ) : qty === 0 ? (
                              <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                onClick={() => addItem(item.id)}
                              >
                                + В корзину
                              </button>
                            ) : (
                              <div className="qty-stepper">
                                <button
                                  type="button"
                                  className="qty-btn"
                                  aria-label={`Уменьшить ${item.name}`}
                                  onClick={() => removeItem(item.id)}
                                >
                                  −
                                </button>
                                <span className="qty-val">{qty}</span>
                                <button
                                  type="button"
                                  className="qty-btn"
                                  aria-label={`Добавить ${item.name}`}
                                  onClick={() => addItem(item.id)}
                                >
                                  +
                                </button>
                              </div>
                            )}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </section>
              );
            })
          )}

          {totalQty > 0 && (
            <MainButton
              text={`Корзина · ${cartTotal} ₽`}
              onClick={() => navigate('/cart')}
            />
          )}
        </>
      )}
    </Layout>
  );
}
