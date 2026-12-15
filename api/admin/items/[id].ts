import { requireAdmin } from '../../../server/auth.js';
import {
  HttpError,
  parsePositiveIntId,
  readJson,
  withErrorHandling,
} from '../../../server/http.js';
import { normalizePhotoUrl } from '../../../server/orders.js';
import { getSupabase } from '../../../server/supabase.js';
import { mapMenuItem, type MenuItemRow } from '../../../server/types.js';

interface UpdateItemBody {
  categoryId?: unknown;
  name?: unknown;
  price?: unknown;
  description?: unknown;
  photoUrl?: unknown;
  isAvailable?: unknown;
  isHidden?: unknown;
  sort?: unknown;
}

export const PATCH = withErrorHandling(async (req: Request) => {
  requireAdmin(req);
  const itemId = parsePositiveIntId(req, 'ID блюда');
  const body = await readJson<UpdateItemBody>(req);

  const patch: Record<string, unknown> = {};
  const supabase = getSupabase();

  if (body.categoryId !== undefined) {
    const categoryId = Number(body.categoryId);
    if (!Number.isInteger(categoryId) || categoryId <= 0) {
      throw new HttpError(400, 'Некорректная категория');
    }
    const { data: catExists, error: catError } = await supabase
      .from('categories')
      .select('id')
      .eq('id', categoryId)
      .maybeSingle();
    if (catError) {
      throw new HttpError(500, 'Не удалось проверить категорию');
    }
    if (!catExists) {
      throw new HttpError(400, 'Указанная категория не найдена');
    }
    patch.category_id = categoryId;
  }

  if (body.name !== undefined) {
    if (typeof body.name !== 'string' || !body.name.trim()) {
      throw new HttpError(400, 'Название блюда не может быть пустым');
    }
    const name = body.name.trim();
    if (name.length > 120) {
      throw new HttpError(400, 'Название блюда слишком длинное (максимум 120 символов)');
    }
    patch.name = name;
  }

  if (body.price !== undefined) {
    const price = Number(body.price);
    if (!Number.isInteger(price) || price < 0 || price > 100000) {
      throw new HttpError(400, 'Цена должна быть целым неотрицательным числом');
    }
    patch.price = price;
  }

  if (body.description !== undefined) {
    if (typeof body.description !== 'string') {
      throw new HttpError(400, 'Некорректное описание');
    }
    const description = body.description.trim();
    if (description.length > 1000) {
      throw new HttpError(400, 'Описание слишком длинное (максимум 1000 символов)');
    }
    patch.description = description;
  }

  if (body.photoUrl !== undefined) {
    patch.photo_url = normalizePhotoUrl(body.photoUrl);
  }

  if (body.isAvailable !== undefined) {
    if (typeof body.isAvailable !== 'boolean') {
      throw new HttpError(400, 'Некорректное значение isAvailable');
    }
    patch.is_available = body.isAvailable;
  }

  if (body.isHidden !== undefined) {
    if (typeof body.isHidden !== 'boolean') {
      throw new HttpError(400, 'Некорректное значение isHidden');
    }
    patch.is_hidden = body.isHidden;
  }

  if (body.sort !== undefined) {
    const sort = Number(body.sort);
    if (!Number.isInteger(sort)) {
      throw new HttpError(400, 'Порядок сортировки должен быть целым числом');
    }
    patch.sort = sort;
  }

  if (Object.keys(patch).length === 0) {
    throw new HttpError(400, 'Нет полей для обновления');
  }

  const { data, error } = await supabase
    .from('menu_items')
    .update(patch)
    .eq('id', itemId)
    .select('id, category_id, name, description, photo_url, price, is_available, is_hidden, sort')
    .maybeSingle();

  if (error) {
    console.error('Failed to update menu_item:', error);
    throw new HttpError(500, 'Не удалось обновить блюдо');
  }
  if (!data) {
    throw new HttpError(404, 'Блюдо не найдено');
  }

  return Response.json({ item: mapMenuItem(data as MenuItemRow) });
});
