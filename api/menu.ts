import { authenticate, requireAdmin } from '../server/auth.js';
import { HttpError, withErrorHandling } from '../server/http.js';
import { getSupabase } from '../server/supabase.js';
import {
  mapCategory,
  mapMenuItem,
  type CategoryRow,
  type MenuItemRow,
} from '../server/types.js';

export const GET = withErrorHandling(async (req: Request) => {
  const url = new URL(req.url);
  const includeHidden = url.searchParams.get('all') === '1';

  if (includeHidden) {
    requireAdmin(req);
  } else {
    authenticate(req);
  }

  const supabase = getSupabase();

  let catQuery = supabase
    .from('categories')
    .select('id, name, sort, is_hidden')
    .order('sort', { ascending: true })
    .order('id', { ascending: true });

  let itemQuery = supabase
    .from('menu_items')
    .select('id, category_id, name, description, photo_url, price, is_available, is_hidden, sort')
    .order('sort', { ascending: true })
    .order('id', { ascending: true });

  if (!includeHidden) {
    catQuery = catQuery.eq('is_hidden', false);
    itemQuery = itemQuery.eq('is_hidden', false);
  }

  const [catRes, itemRes] = await Promise.all([catQuery, itemQuery]);

  if (catRes.error) {
    console.error('Failed to fetch categories:', catRes.error);
    throw new HttpError(500, 'Не удалось загрузить категории');
  }
  if (itemRes.error) {
    console.error('Failed to fetch menu_items:', itemRes.error);
    throw new HttpError(500, 'Не удалось загрузить меню');
  }

  const categories = ((catRes.data ?? []) as CategoryRow[]).map(mapCategory);
  const visibleCategoryIds = new Set(categories.map((c) => c.id));

  const items = ((itemRes.data ?? []) as MenuItemRow[])
    .filter((item) => includeHidden || visibleCategoryIds.has(item.category_id))
    .map(mapMenuItem);

  return Response.json({ categories, items });
});
