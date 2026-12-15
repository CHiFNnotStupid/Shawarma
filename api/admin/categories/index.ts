import { requireAdmin } from '../../../server/auth.js';
import { HttpError, readJson, withErrorHandling } from '../../../server/http.js';
import { getSupabase } from '../../../server/supabase.js';
import { mapCategory, type CategoryRow } from '../../../server/types.js';

interface CreateCategoryBody {
  name?: unknown;
  sort?: unknown;
}

export const POST = withErrorHandling(async (req: Request) => {
  requireAdmin(req);
  const body = await readJson<CreateCategoryBody>(req);

  if (typeof body.name !== 'string' || !body.name.trim()) {
    throw new HttpError(400, 'Укажите название категории');
  }
  const name = body.name.trim();
  if (name.length > 80) {
    throw new HttpError(400, 'Название категории слишком длинное (максимум 80 символов)');
  }

  let sort = 0;
  if (body.sort !== undefined) {
    const parsedSort = Number(body.sort);
    if (!Number.isInteger(parsedSort)) {
      throw new HttpError(400, 'Порядок сортировки должен быть целым числом');
    }
    sort = parsedSort;
  }

  const supabase = getSupabase();
  const { data, error } = await supabase
    .from('categories')
    .insert({ name, sort, is_hidden: false })
    .select('id, name, sort, is_hidden')
    .single();

  if (error || !data) {
    console.error('Failed to create category:', error);
    throw new HttpError(500, 'Не удалось создать категорию');
  }

  return Response.json({ category: mapCategory(data as CategoryRow) }, { status: 201 });
});
