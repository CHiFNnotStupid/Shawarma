import { createClient } from '@supabase/supabase-js';

const url = process.env.SUPABASE_URL?.trim();
const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
const schema = process.env.SUPABASE_SCHEMA?.trim() || 'public';

if (!url || !key) {
  console.error('❌ Заполните SUPABASE_URL и SUPABASE_SERVICE_ROLE_KEY в файле .env');
  process.exit(1);
}

// Проверяем, не подставлен ли случайно публичный anon/publishable ключ вместо service_role
let keyRole = 'unknown';
if (key.startsWith('sb_publishable_')) {
  keyRole = 'publishable (anon)';
} else if (key.startsWith('sb_secret_')) {
  keyRole = 'secret (service_role)';
} else if (key.startsWith('eyJ')) {
  try {
    const payload = JSON.parse(Buffer.from(key.split('.')[1], 'base64url').toString('utf8'));
    if (typeof payload?.role === 'string') {
      keyRole = payload.role;
    }
  } catch {
    // ignore malformed JWT
  }
}

let parsedUrl;
try {
  parsedUrl = new URL(url);
} catch {
  console.error('❌ Некорректный SUPABASE_URL в файле .env');
  process.exit(1);
}

if (parsedUrl.pathname !== '/' && parsedUrl.pathname !== '') {
  console.warn(
    `⚠️  В SUPABASE_URL указан лишний путь "${parsedUrl.pathname}". Удалите его в .env — оставьте только ${parsedUrl.origin}`,
  );
}

console.log(`🔗 Подключение к: ${parsedUrl.host} (схема: ${schema}, роль ключа: ${keyRole})`);

if (keyRole === 'anon' || keyRole === 'publishable (anon)') {
  console.error(
    '❌ В SUPABASE_SERVICE_ROLE_KEY вставлен публичный ключ (anon / publishable)!\n' +
      '   Из-за включённого RLS он возвращает 0 строк. Замените его на секретный ключ service_role / sb_secret_...',
  );
  process.exit(1);
}

const supabase = createClient(parsedUrl.origin, key, {
  auth: { persistSession: false, autoRefreshToken: false },
  db: { schema },
});

const tables = ['categories', 'menu_items', 'orders', 'order_items'];

for (const table of tables) {
  const { count, error } = await supabase
    .from(table)
    .select('*', { count: 'exact', head: true });

  if (error) {
    const details = error.message || error.hint || error.code || JSON.stringify(error);
    console.error(`❌ Ошибка доступа к таблице "${table}": ${details}`);
    if (error.code === '42501') {
      console.error(
        '   Выполните в Supabase SQL Editor:\n' +
          '   grant usage on schema public to service_role;\n' +
          '   grant all on all tables in schema public to service_role;\n' +
          '   grant all on all sequences in schema public to service_role;',
      );
    }
    process.exit(1);
  }
  console.log(`✅ Таблица "${table}": найдено записей — ${count ?? 0}`);
}

console.log('🚀 Подключение к Supabase проверено успешно.');
