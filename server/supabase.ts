import { createClient } from '@supabase/supabase-js';
import { getSupabaseConfig } from '../supabase.config.js';

function buildClient() {
  const config = getSupabaseConfig();
  return createClient(config.url, config.serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    db: {
      schema: config.schema,
    },
  });
}

type ServerSupabaseClient = ReturnType<typeof buildClient>;

let cachedClient: ServerSupabaseClient | null = null;

/**
 * Серверный клиент Supabase (использует service_role ключ и работает только в /api и /server).
 */
export function getSupabase(): ServerSupabaseClient {
  if (cachedClient) return cachedClient;

  const client = buildClient();
  cachedClient = client;
  return client;
}
