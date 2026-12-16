export interface SupabaseConfig {

  url: string;

  serviceRoleKey: string;

  anonKey: string;
 
  schema: string;
}

export const supabaseConfig: SupabaseConfig = {
  url: process.env.SUPABASE_URL?.trim() ?? '',
  serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ?? '',
  anonKey: process.env.SUPABASE_ANON_KEY?.trim() ?? '',
  schema: process.env.SUPABASE_SCHEMA?.trim() || 'public',
};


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
