import { NavLink, useNavigate } from 'react-router';
import { useCart } from '../context/CartContext';
import { inTelegram } from '../telegram';
import type { AuthUser } from '../types';

interface LayoutProps {
  user: AuthUser;
  showTabs?: boolean;
  backTitle?: string;
  children: React.ReactNode;
}

export function Layout({
  user,
  showTabs = true,
  backTitle,
  children,
}: LayoutProps) {
  const { totalQty } = useCart();
  const navigate = useNavigate();

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="header-top">
          {backTitle && !inTelegram ? (
            <button
              type="button"
              className="back-inline-btn"
              onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/'))}
            >
              ← {backTitle}
            </button>
          ) : (
            <div className="brand-row">
              <div>
                <div className="brand-title">Шаверма-лаб</div>
                <div className="brand-sub">Привет, {user.firstName}</div>
              </div>
            </div>
          )}
          {totalQty > 0 && showTabs && (
            <NavLink to="/cart" className="cart-pill">
              Корзина · {totalQty}
            </NavLink>
          )}
        </div>

        {showTabs && (
          <nav className="nav-tabs" aria-label="Разделы">
            <NavLink
              to="/"
              end
              className={({ isActive }) => `nav-tab ${isActive ? 'active' : ''}`}
            >
              Меню
            </NavLink>
            <NavLink
              to="/orders"
              className={({ isActive }) => `nav-tab ${isActive ? 'active' : ''}`}
            >
              Мои заказы
            </NavLink>
            {user.isAdmin && (
              <NavLink
                to="/admin"
                className={({ isActive }) => `nav-tab ${isActive ? 'active' : ''}`}
              >
                Оператор
              </NavLink>
            )}
          </nav>
        )}
      </header>

      <main className="app-content">{children}</main>
    </div>
  );
}
