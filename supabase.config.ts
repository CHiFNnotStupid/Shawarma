/**
 * Конфигурационный файл подключения к базе данных Supabase.
 *
 * Рекомендуемый способ: задайте переменные SUPABASE_URL и SUPABASE_SERVICE_ROLE_KEY
 * в локальном файле `.env` и в Settings -> Environment Variables на Vercel.
 *
 * ВАЖНО: Никогда не коммитьте реальный `serviceRoleKey` в git и не передавайте его
 * во фронтенд (не используйте префикс VITE_).
 */

export interface SupabaseConfig {
  /** URL проекта Supabase, например: https://xyzcompany.supabase.co */
  url: string;
  /** Секретный ключ service_role для работы серверных функций Vercel */
  serviceRoleKey: string;
  /** Публичный anon-ключ (опционально) */
  anonKey: string;
  /** Схема PostgreSQL (по умолчанию public) */
  schema: string;
}

export const supabaseConfig: SupabaseConfig = {
  url: process.env.SUPABASE_URL?.trim() ?? '',
  serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ?? '',
  anonKey: process.env.SUPABASE_ANON_KEY?.trim() ?? '',
  schema: process.env.SUPABASE_SCHEMA?.trim() || 'public',
};

/**
 * Возвращает провалидированную конфигурацию Supabase или бросает понятную ошибку,
 * если обязательные параметры подключения не заполнены.
 */
export function getSupabaseConfig(): SupabaseConfig {
  const url = process.env.SUPABASE_URL?.trim() || supabaseConfig.url;
  const serviceRoleKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || supabaseConfig.serviceRoleKey;
  const anonKey = process.env.SUPABASE_ANON_KEY?.trim() || supabaseConfig.anonKey;
  const schema = process.env.SUPABASE_SCHEMA?.trim() || supabaseConfig.schema || 'public';

  if (!url || !serviceRoleKey) {
    throw new Error(
      'Не настроено подключение к Supabase: проверьте SUPABASE_URL и SUPABASE_SERVICE_ROLE_KEY в .env или supabase.config.ts',
    );
  }

  let normalizedUrl: string;
  try {
    normalizedUrl = new URL(url).origin;
  } catch {
    throw new Error('Некорректный SUPABASE_URL: ожидается адрес вида https://xxxx.supabase.co');
  }

  return { url: normalizedUrl, serviceRoleKey, anonKey, schema };
}
