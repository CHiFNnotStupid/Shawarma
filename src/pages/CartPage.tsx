import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { createOrder, fetchMenu } from '../api';
import { Layout } from '../components/Layout';
import { MainButton } from '../components/MainButton';
import { ErrorBox, LoadingBox } from '../components/StateView';
import { useBackButton } from '../components/useBackButton';
import { useCart } from '../context/CartContext';
import { usePolling } from '../hooks/usePolling';
import {
  hapticNotify,
  inTelegram,
  showTgAlert,
  tg,
} from '../telegram';
import type { AuthUser, DeliveryType, MenuItem } from '../types';

function requestWriteAccessSafe(): Promise<void> {
  if (!inTelegram || !tg.isVersionAtLeast('6.9')) {
    return Promise.resolve();
  }
  if (tg.initDataUnsafe.user?.allows_write_to_pm) {
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    try {
      tg.requestWriteAccess(() => resolve());
    } catch {
      resolve();
    }
  });
}

function scrollFieldOnFocus(e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) {
  window.setTimeout(() => {
    e.target.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, 250);
}

export function CartPage({ user }: { user: AuthUser }) {
  useBackButton('/');
  const navigate = useNavigate();
  const { items: cart, addItem, removeItem, setQty, clearCart, pruneInvalid } = useCart();

  const { data, loading, error, reload } = usePolling(() => fetchMenu(false), null);

  const [deliveryType, setDeliveryType] = useState<DeliveryType>('delivery');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [comment, setComment] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!data) return;
    pruneInvalid(new Set(data.items.map((item) => item.id)));
  }, [data, pruneInvalid]);

  const cartLines = useMemo(() => {
    if (!data) return [];
    const byId = new Map<number, MenuItem>();
    for (const item of data.items) {
      byId.set(item.id, item);
    }
    const lines: { item: MenuItem; qty: number }[] = [];
    for (const [idStr, qty] of Object.entries(cart)) {
      const item = byId.get(Number(idStr));
      if (item) {
        lines.push({ item, qty });
      }
    }
    return lines;
  }, [data, cart]);

  const unavailableLines = cartLines.filter((l) => !l.item.isAvailable);
  const availableLines = cartLines.filter((l) => l.item.isAvailable);
  const total = availableLines.reduce((sum, l) => sum + l.item.price * l.qty, 0);

  const canUseTelegramContact = inTelegram && tg.isVersionAtLeast('6.9');

  function askPhoneFromTelegram() {
    if (!canUseTelegramContact) return;
    try {
      tg.requestContact((shared, res) => {
        if (shared && res?.status === 'sent' && res.responseUnsafe?.contact?.phone_number) {
          setPhone(res.responseUnsafe.contact.phone_number);
          setFormError(null);
        }
      });
    } catch {
      showTgAlert('Не удалось запросить номер из Telegram, введите вручную.');
    }
  }

  async function handleSubmit() {
    if (submitting) return;
    setFormError(null);

    if (availableLines.length === 0) {
      setFormError('В корзине нет доступных блюд');
      return;
    }
    if (unavailableLines.length > 0) {
      setFormError('Удалите из корзины блюда, которых нет в наличии');
      return;
    }

    const cleanPhone = phone.replace(/[^\d+]/g, '');
    if (!/^\+?\d{10,15}$/.test(cleanPhone)) {
      setFormError('Укажите корректный номер телефона (например, +79991234567)');
      return;
    }

    if (deliveryType === 'delivery' && address.trim().length < 5) {
      setFormError('Укажите адрес доставки (минимум 5 символов)');
      return;
    }

    setSubmitting(true);
    try {
      await requestWriteAccessSafe();

      const order = await createOrder({
        items: availableLines.map((l) => ({ itemId: l.item.id, qty: l.qty })),
        deliveryType,
        address: deliveryType === 'delivery' ? address.trim() : undefined,
        phone: cleanPhone,
        comment: comment.trim() || undefined,
      });

      clearCart();
      hapticNotify('success');
      navigate(`/orders/${order.id}`, { replace: true });
    } catch (err) {
      hapticNotify('error');
      const msg = err instanceof Error ? err.message : 'Не удалось оформить заказ';
      setFormError(msg);
      showTgAlert(msg);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Layout user={user} showTabs={false} backTitle="К меню">
      <div className="page-head">
        <h1>Корзина</h1>
        {cartLines.length > 0 && (
          <button type="button" className="text-btn" onClick={clearCart}>
            Очистить
          </button>
        )}
      </div>

      {loading && <LoadingBox text="Проверяем актуальные цены…" />}
      {!loading && error && <ErrorBox message={error} onRetry={reload} />}

      {!loading && !error && cartLines.length === 0 && (
        <div className="state-box">
          <p className="muted">Корзина пока пуста.</p>
          <Link to="/" className="btn btn-primary">
            Выбрать шаверму
          </Link>
        </div>
      )}

      {!loading && !error && cartLines.length > 0 && (
        <>
          <div className="card-list">
            {cartLines.map(({ item, qty }) => (
              <div
                key={item.id}
                className={`cart-line ${!item.isAvailable ? 'unavailable' : ''}`}
              >
                <div className="cart-line-info">
                  <div className="cart-line-name">{item.name}</div>
                  {item.isAvailable ? (
                    <div className="muted">
                      {item.price} ₽ × {qty} = <b>{item.price * qty} ₽</b>
                    </div>
                  ) : (
                    <div className="error-text">Нет в наличии — удалите из корзины</div>
                  )}
                </div>
                {item.isAvailable ? (
                  <div className="qty-stepper">
                    <button
                      type="button"
                      className="qty-btn"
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
                ) : (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setQty(item.id, 0)}
                  >
                    Удалить
                  </button>
                )}
              </div>
            ))}
          </div>

          <section className="form-card">
            <h2 className="section-title">Способ получения</h2>
            <div className="segmented">
              <button
                type="button"
                className={`seg-btn ${deliveryType === 'delivery' ? 'active' : ''}`}
                onClick={() => setDeliveryType('delivery')}
              >
                Доставка
              </button>
              <button
                type="button"
                className={`seg-btn ${deliveryType === 'pickup' ? 'active' : ''}`}
                onClick={() => {
                  setDeliveryType('pickup');
                  setAddress('');
                }}
              >
                Самовывоз
              </button>
            </div>

            {deliveryType === 'delivery' && (
              <label className="field">
                <span>Адрес доставки *</span>
                <input
                  type="text"
                  placeholder="Улица, дом, подъезд, квартира"
                  value={address}
                  maxLength={300}
                  onFocus={scrollFieldOnFocus}
                  onChange={(e) => setAddress(e.target.value)}
                />
              </label>
            )}

            <label className="field">
              <span>Телефон *</span>
              <div className="phone-row">
                <input
                  type="tel"
                  inputMode="tel"
                  placeholder="+7 999 123-45-67"
                  value={phone}
                  onFocus={scrollFieldOnFocus}
                  onChange={(e) => setPhone(e.target.value)}
                />
                {canUseTelegramContact && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={askPhoneFromTelegram}
                  >
                    Из Telegram
                  </button>
                )}
              </div>
            </label>

            <label className="field">
              <span>Комментарий к заказу</span>
              <textarea
                rows={2}
                placeholder="Без лука, код домофона 42, сдача с 1000…"
                value={comment}
                maxLength={500}
                onFocus={scrollFieldOnFocus}
                onChange={(e) => setComment(e.target.value)}
              />
            </label>

            {formError && <p className="error-text">{formError}</p>}

            <div className="summary-row">
              <span>Итого (оплата при получении)</span>
              <strong>{total} ₽</strong>
            </div>
          </section>

          <MainButton
            text={`Оформить заказ · ${total} ₽`}
            loading={submitting}
            disabled={availableLines.length === 0 || unavailableLines.length > 0}
            onClick={() => void handleSubmit()}
          />
        </>
      )}
    </Layout>
  );
}
