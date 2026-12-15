import { requireAdmin } from '../../../server/auth.js';
import {
  HttpError,
  parsePositiveIntId,
  readJson,
  withErrorHandling,
} from '../../../server/http.js';
import { getSupabase } from '../../../server/supabase.js';
import { mapCategory, type CategoryRow } from '../../../server/types.js';

interface UpdateCategoryBody {
  name?: unknown;
  sort?: unknown;
  isHidden?: unknown;
}

export const PATCH = withErrorHandling(async (req: Request) => {
  requireAdmin(req);
  const categoryId = parsePositiveIntId(req, 'ID категории');
  const body = await readJson<UpdateCategoryBody>(req);

  const patch: Record<string, unknown> = {};

  if (body.name !== undefined) {
    if (typeof body.name !== 'string' || !body.name.trim()) {
      throw new HttpError(400, 'Название категории не может быть пустым');
    }
    const name = body.name.trim();
    if (name.length > 80) {
      throw new HttpError(400, 'Название категории слишком длинное (максимум 80 символов)');
    }
    patch.name = name;
  }

  if (body.sort !== undefined) {
    const sort = Number(body.sort);
    if (!Number.isInteger(sort)) {
      throw new HttpError(400, 'Порядок сортировки должен быть целым числом');
    }
    patch.sort = sort;
  }

  if (body.isHidden !== undefined) {
    if (typeof body.isHidden !== 'boolean') {
      throw new HttpError(400, 'Некорректное значение isHidden');
    }
    patch.is_hidden = body.isHidden;
  }

  if (Object.keys(patch).length === 0) {
    throw new HttpError(400, 'Нет полей для обновления');
  }

  const supabase = getSupabase();
  const { data, error } = await supabase
    .from('categories')
    .update(patch)
    .eq('id', categoryId)
    .select('id, name, sort, is_hidden')
    .maybeSingle();

  if (error) {
    console.error('Failed to update category:', error);
    throw new HttpError(500, 'Не удалось обновить категорию');
  }
  if (!data) {
    throw new HttpError(404, 'Категория не найдена');
  }

  return Response.json({ category: mapCategory(data as CategoryRow) });
});
