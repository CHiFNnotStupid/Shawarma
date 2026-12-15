import { requireAdmin } from '../../../server/auth.js';
import { HttpError, readJson, withErrorHandling } from '../../../server/http.js';
import { normalizePhotoUrl } from '../../../server/orders.js';
import { getSupabase } from '../../../server/supabase.js';
import { mapMenuItem, type MenuItemRow } from '../../../server/types.js';

interface CreateItemBody {
  categoryId?: unknown;
  name?: unknown;
  price?: unknown;
  description?: unknown;
  photoUrl?: unknown;
  isAvailable?: unknown;
  isHidden?: unknown;
  sort?: unknown;
}

export const POST = withErrorHandling(async (req: Request) => {
  requireAdmin(req);
  const body = await readJson<CreateItemBody>(req);

  const categoryId = Number(body.categoryId);
  if (!Number.isInteger(categoryId) || categoryId <= 0) {
    throw new HttpError(400, 'Выберите категорию');
  }

  if (typeof body.name !== 'string' || !body.name.trim()) {
    throw new HttpError(400, 'Укажите название блюда');
  }
  const name = body.name.trim();
  if (name.length > 120) {
    throw new HttpError(400, 'Название блюда слишком длинное (максимум 120 символов)');
  }

  const price = Number(body.price);
  if (!Number.isInteger(price) || price < 0 || price > 100000) {
    throw new HttpError(400, 'Цена должна быть целым неотрицательным числом');
  }

  let description = '';
  if (body.description !== undefined && body.description !== null) {
    if (typeof body.description !== 'string') {
      throw new HttpError(400, 'Некорректное описание');
    }
    description = body.description.trim();
    if (description.length > 1000) {
      throw new HttpError(400, 'Описание слишком длинное (максимум 1000 символов)');
    }
  }

  const photoUrl = normalizePhotoUrl(body.photoUrl);

  const isAvailable =
    body.isAvailable === undefined ? true : Boolean(body.isAvailable);
  const isHidden = body.isHidden === undefined ? false : Boolean(body.isHidden);

  let sort = 0;
  if (body.sort !== undefined) {
    const parsedSort = Number(body.sort);
    if (!Number.isInteger(parsedSort)) {
      throw new HttpError(400, 'Порядок сортировки должен быть целым числом');
    }
    sort = parsedSort;
  }

  const supabase = getSupabase();

  const { data: catExists, error: catError } = await supabase
    .from('categories')
    .select('id')
    .eq('id', categoryId)
    .maybeSingle();

  if (catError) {
    console.error('Failed to verify category:', catError);
    throw new HttpError(500, 'Не удалось проверить категорию');
  }
  if (!catExists) {
    throw new HttpError(400, 'Указанная категория не найдена');
  }

  const { data, error } = await supabase
    .from('menu_items')
    .insert({
      category_id: categoryId,
      name,
      description,
      photo_url: photoUrl,
      price,
      is_available: isAvailable,
      is_hidden: isHidden,
      sort,
    })
    .select('id, category_id, name, description, photo_url, price, is_available, is_hidden, sort')
    .single();

  if (error || !data) {
    console.error('Failed to create menu_item:', error);
    throw new HttpError(500, 'Не удалось создать блюдо');
  }

  return Response.json({ item: mapMenuItem(data as MenuItemRow) }, { status: 201 });
});
