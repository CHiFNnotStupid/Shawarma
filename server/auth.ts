import { parse, validate } from '@tma.js/init-data-node';
import { HttpError } from './http.js';
import type { AuthUser } from './types.js';

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);
const INIT_DATA_TTL_SECONDS = 86400; // 24 часа

export function mockAuthAllowed(req: Request): boolean {
  const vercelEnv = process.env.VERCEL_ENV ?? 'development';
  let hostname = '';
  try {
    hostname = new URL(req.url).hostname;
  } catch {
    return false;
  }
  return (
    process.env.ALLOW_MOCK_AUTH === '1' &&
    vercelEnv === 'development' &&
    LOCAL_HOSTS.has(hostname)
  );
}

export function parseAdminIds(): Set<number> {
  const raw = process.env.ADMIN_IDS ?? '';
  const ids = new Set<number>();
  for (const part of raw.split(',')) {
    const num = Number(part.trim());
    if (Number.isInteger(num) && num > 0) {
      ids.add(num);
    }
  }
  return ids;
}

export function authenticate(req: Request): AuthUser {
  const header = req.headers.get('authorization')?.trim() ?? '';
  if (!header) {
    throw new HttpError(401, 'Нет авторизации');
  }

  const spaceIdx = header.indexOf(' ');
  if (spaceIdx <= 0) {
    throw new HttpError(401, 'Неверный формат заголовка Authorization');
  }

  const scheme = header.slice(0, spaceIdx).toLowerCase();
  const payload = header.slice(spaceIdx + 1).trim();
  const adminIds = parseAdminIds();

  if (scheme === 'tma') {
    const botToken = process.env.BOT_TOKEN?.trim();
    if (!botToken) {
      console.error('BOT_TOKEN is not configured');
      throw new HttpError(500, 'Сервер не настроен для проверки Telegram');
    }
    if (!payload) {
      throw new HttpError(401, 'Пустые данные Telegram (initData)');
    }

    try {
      validate(payload, botToken, { expiresIn: INIT_DATA_TTL_SECONDS });
    } catch {
      throw new HttpError(
        401,
        'Сессия Telegram недействительна или устарела. Закройте и откройте приложение заново.',
      );
    }

    const parsed = parse(payload);
    const tgUser = parsed.user;
    if (!tgUser || typeof tgUser.id !== 'number') {
      throw new HttpError(401, 'В initData отсутствуют данные пользователя');
    }

    const fullName = [tgUser.first_name, tgUser.last_name].filter(Boolean).join(' ').trim();
    return {
      id: tgUser.id,
      firstName: fullName || tgUser.username || `Пользователь #${tgUser.id}`,
      username: tgUser.username,
      isAdmin: adminIds.has(tgUser.id),
    };
  }

  if (scheme === 'mock' && mockAuthAllowed(req)) {
    try {
      const decoded = decodeURIComponent(payload);
      const mockUser = JSON.parse(decoded) as {
        id?: unknown;
        first_name?: unknown;
        username?: unknown;
      };
      const id = Number(mockUser.id);
      if (!Number.isInteger(id) || id <= 0) {
        throw new Error('Invalid mock user id');
      }
      const firstName =
        typeof mockUser.first_name === 'string' && mockUser.first_name.trim()
          ? mockUser.first_name.trim()
          : `Пользователь #${id}`;
      const username =
        typeof mockUser.username === 'string' ? mockUser.username : undefined;

      return {
        id,
        firstName,
        username,
        isAdmin: adminIds.has(id) || id === 999999,
      };
    } catch {
      throw new HttpError(401, 'Некорректные данные мок-авторизации');
    }
  }

  throw new HttpError(401, 'Нет авторизации');
}

export function requireAdmin(req: Request): AuthUser {
  const user = authenticate(req);
  if (!user.isAdmin) {
    throw new HttpError(403, 'Доступ запрещён: требуется роль оператора');
  }
  return user;
}
