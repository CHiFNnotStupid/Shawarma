import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import { fetchMe } from './api';
import { ErrorBox, LoadingBox } from './components/StateView';
import { CartProvider } from './context/CartContext';
import { usePolling } from './hooks/usePolling';
import { AdminMenuPage } from './pages/AdminMenuPage';
import { AdminOrdersPage } from './pages/AdminOrdersPage';
import { CartPage } from './pages/CartPage';
import { ItemPage } from './pages/ItemPage';
import { MenuPage } from './pages/MenuPage';
import { OrderDetailPage } from './pages/OrderDetailPage';
import { OrdersPage } from './pages/OrdersPage';
import { inTelegram } from './telegram';

export function App() {
  const { data: user, loading, error, reload } = usePolling(() => fetchMe(), null);

  if (loading) {
    return (
      <div className="app-shell centered-shell">
        <LoadingBox text="Запускаем приложение…" />
      </div>
    );
  }

  if (error || !user) {
    return (
      <div className="app-shell centered-shell">
        <div className="auth-error-wrap">
          <h1>Шаверма-лаб</h1>
          <ErrorBox
            message={
              error ||
              'Не удалось авторизоваться. Откройте приложение через бота в Telegram.'
            }
            onRetry={reload}
          />
          {!inTelegram && import.meta.env.DEV && (
            <p className="muted small center">
              Локальная отладка: добавьте <code>?mock=client</code> или{' '}
              <code>?mock=admin</code> к адресу.
            </p>
          )}
        </div>
      </div>
    );
  }

  return (
    <CartProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<MenuPage user={user} />} />
          <Route path="/item/:id" element={<ItemPage user={user} />} />
          <Route path="/cart" element={<CartPage user={user} />} />
          <Route path="/orders" element={<OrdersPage user={user} />} />
          <Route path="/orders/:id" element={<OrderDetailPage user={user} />} />
          <Route
            path="/admin"
            element={
              user.isAdmin ? <AdminOrdersPage user={user} /> : <Navigate to="/" replace />
            }
          />
          <Route
            path="/admin/menu"
            element={
              user.isAdmin ? <AdminMenuPage user={user} /> : <Navigate to="/" replace />
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </CartProvider>
  );
}
