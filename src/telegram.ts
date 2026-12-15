export const tg = window.Telegram.WebApp;

/** true — приложение запущено внутри Telegram и получило подписанные initData */
export const inTelegram = tg.initData !== '';

export interface DevMockUser {
  id: number;
  first_name: string;
  username?: string;
}

export const devMock: { user: DevMockUser | null } = {
  user: null,
};

export function authHeader(): string | null {
  if (inTelegram) {
    return `tma ${tg.initData}`;
  }
  if (import.meta.env.DEV && devMock.user) {
    return `mock ${encodeURIComponent(JSON.stringify(devMock.user))}`;
  }
  return null;
}

export function hapticImpact(style: 'light' | 'medium' | 'heavy' = 'light'): void {
  if (!inTelegram) return;
  try {
    tg.HapticFeedback.impactOccurred(style);
  } catch {
    // Игнорируем на старых версиях клиента
  }
}

export function hapticNotify(type: 'success' | 'warning' | 'error'): void {
  if (!inTelegram) return;
  try {
    tg.HapticFeedback.notificationOccurred(type);
  } catch {
    // Игнорируем на старых версиях клиента
  }
}

export function showTgAlert(message: string): void {
  if (inTelegram) {
    try {
      tg.showAlert(message);
      return;
    } catch {
      // fallback ниже
    }
  }
  window.alert(message);
}

export function showTgConfirm(message: string): Promise<boolean> {
  if (inTelegram) {
    return new Promise((resolve) => {
      try {
        tg.showConfirm(message, (ok) => resolve(Boolean(ok)));
      } catch {
        resolve(window.confirm(message));
      }
    });
  }
  return Promise.resolve(window.confirm(message));
}
