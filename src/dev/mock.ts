import { devMock, type DevMockUser } from '../telegram';

const ROLE_KEY = 'shawarma_dev_mock_role';
const THEME_KEY = 'shawarma_dev_mock_theme';

const MOCK_USERS: Record<'client' | 'admin', DevMockUser> = {
  client: { id: 111111, first_name: 'Алексей (мок)', username: 'mock_client' },
  admin: { id: 999999, first_name: 'Оператор (мок)', username: 'mock_admin' },
};

function applyMockTheme(theme: string | null): void {
  const root = document.documentElement;
  if (theme === 'dark') {
    root.style.setProperty('--tg-theme-bg-color', '#17212b');
    root.style.setProperty('--tg-theme-secondary-bg-color', '#232e3c');
    root.style.setProperty('--tg-theme-text-color', '#f5f5f5');
    root.style.setProperty('--tg-theme-hint-color', '#7f91a4');
    root.style.setProperty('--tg-theme-link-color', '#6ab2f2');
    root.style.setProperty('--tg-theme-button-color', '#5288c1');
    root.style.setProperty('--tg-theme-button-text-color', '#ffffff');
    root.style.setProperty('--tg-theme-destructive-text-color', '#ec3942');
    root.style.colorScheme = 'dark';
  } else if (theme === 'light') {
    root.style.removeProperty('--tg-theme-bg-color');
    root.style.removeProperty('--tg-theme-secondary-bg-color');
    root.style.removeProperty('--tg-theme-text-color');
    root.style.removeProperty('--tg-theme-hint-color');
    root.style.removeProperty('--tg-theme-link-color');
    root.style.removeProperty('--tg-theme-button-color');
    root.style.removeProperty('--tg-theme-button-text-color');
    root.style.removeProperty('--tg-theme-destructive-text-color');
    root.style.colorScheme = 'light';
  }
}

export function setupMock(): void {
  const params = new URLSearchParams(window.location.search);
  const roleParam = params.get('mock');
  const themeParam = params.get('theme');

  if (roleParam === 'off') {
    sessionStorage.removeItem(ROLE_KEY);
    sessionStorage.removeItem(THEME_KEY);
  } else if (roleParam === 'client' || roleParam === 'admin') {
    sessionStorage.setItem(ROLE_KEY, roleParam);
  }

  if (themeParam === 'dark' || themeParam === 'light') {
    sessionStorage.setItem(THEME_KEY, themeParam);
  }

  const activeRole = sessionStorage.getItem(ROLE_KEY);
  const activeTheme = sessionStorage.getItem(THEME_KEY);

  applyMockTheme(activeTheme);

  if (activeRole === 'client' || activeRole === 'admin') {
    devMock.user = MOCK_USERS[activeRole];
    console.info(
      `[DEV MOCK] Активна роль "${activeRole}" (ID ${devMock.user.id}). Для отключения используйте ?mock=off`,
    );
  } else {
    devMock.user = null;
    console.info(
      '[DEV MOCK] Мок выключен. Добавьте ?mock=client или ?mock=admin (и &theme=dark) в URL.',
    );
  }
}
