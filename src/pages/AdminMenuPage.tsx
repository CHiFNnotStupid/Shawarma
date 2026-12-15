import { useState } from 'react';
import {
  createCategory,
  createMenuItem,
  fetchMenu,
  updateCategory,
  updateMenuItem,
} from '../api';
import { Layout } from '../components/Layout';
import { ErrorBox, LoadingBox } from '../components/StateView';
import { useBackButton } from '../components/useBackButton';
import { usePolling } from '../hooks/usePolling';
import { showTgAlert } from '../telegram';
import type { AuthUser, Category, MenuItem } from '../types';

export function AdminMenuPage({ user }: { user: AuthUser }) {
  useBackButton('/admin');
  const { data, loading, error, reload } = usePolling(() => fetchMenu(true), null);

  const [newCatName, setNewCatName] = useState('');
  const [newCatSort, setNewCatSort] = useState('10');
  const [editingCatId, setEditingCatId] = useState<number | null>(null);
  const [editCatName, setEditCatName] = useState('');
  const [editCatSort, setEditCatSort] = useState('0');

  const [newItemCatId, setNewItemCatId] = useState('');
  const [newItemName, setNewItemName] = useState('');
  const [newItemPrice, setNewItemPrice] = useState('');
  const [newItemDesc, setNewItemDesc] = useState('');
  const [newItemPhoto, setNewItemPhoto] = useState('');
  const [newItemSort, setNewItemSort] = useState('10');

  const [editingItemId, setEditingItemId] = useState<number | null>(null);
  const [editItemCatId, setEditItemCatId] = useState('');
  const [editItemName, setEditItemName] = useState('');
  const [editItemPrice, setEditItemPrice] = useState('');
  const [editItemDesc, setEditItemDesc] = useState('');
  const [editItemPhoto, setEditItemPhoto] = useState('');
  const [editItemSort, setEditItemSort] = useState('0');

  const [saving, setSaving] = useState(false);

  async function handleCreateCategory(e: React.FormEvent) {
    e.preventDefault();
    if (!newCatName.trim() || saving) return;
    setSaving(true);
    try {
      await createCategory({
        name: newCatName.trim(),
        sort: Number(newCatSort) || 0,
      });
      setNewCatName('');
      await reload();
    } catch (err) {
      showTgAlert(err instanceof Error ? err.message : 'Ошибка создания категории');
    } finally {
      setSaving(false);
    }
  }

  function startEditCategory(cat: Category) {
    setEditingCatId(cat.id);
    setEditCatName(cat.name);
    setEditCatSort(String(cat.sort));
  }

  async function saveCategory(catId: number) {
    if (saving) return;
    setSaving(true);
    try {
      await updateCategory(catId, {
        name: editCatName.trim(),
        sort: Number(editCatSort) || 0,
      });
      setEditingCatId(null);
      await reload();
    } catch (err) {
      showTgAlert(err instanceof Error ? err.message : 'Ошибка сохранения категории');
    } finally {
      setSaving(false);
    }
  }

  async function toggleCategoryHidden(cat: Category) {
    if (saving) return;
    setSaving(true);
    try {
      await updateCategory(cat.id, { isHidden: !cat.isHidden });
      await reload();
    } catch (err) {
      showTgAlert(err instanceof Error ? err.message : 'Ошибка обновления категории');
    } finally {
      setSaving(false);
    }
  }

  async function handleCreateItem(e: React.FormEvent) {
    e.preventDefault();
    if (!data || saving) return;
    const catId = Number(newItemCatId || data.categories[0]?.id);
    const price = Number(newItemPrice);
    if (!catId) {
      showTgAlert('Сначала создайте категорию');
      return;
    }
    if (!newItemName.trim()) {
      showTgAlert('Введите название блюда');
      return;
    }
    if (!Number.isInteger(price) || price < 0) {
      showTgAlert('Цена должна быть целым неотрицательным числом');
      return;
    }

    setSaving(true);
    try {
      await createMenuItem({
        categoryId: catId,
        name: newItemName.trim(),
        price,
        description: newItemDesc.trim(),
        photoUrl: newItemPhoto.trim(),
        sort: Number(newItemSort) || 0,
      });
      setNewItemName('');
      setNewItemPrice('');
      setNewItemDesc('');
      setNewItemPhoto('');
      await reload();
    } catch (err) {
      showTgAlert(err instanceof Error ? err.message : 'Ошибка создания блюда');
    } finally {
      setSaving(false);
    }
  }

  function startEditItem(item: MenuItem) {
    setEditingItemId(item.id);
    setEditItemCatId(String(item.categoryId));
    setEditItemName(item.name);
    setEditItemPrice(String(item.price));
    setEditItemDesc(item.description);
    setEditItemPhoto(item.photoUrl);
    setEditItemSort(String(item.sort));
  }

  async function saveItem(itemId: number) {
    if (saving) return;
    const price = Number(editItemPrice);
    if (!Number.isInteger(price) || price < 0) {
      showTgAlert('Цена должна быть целым неотрицательным числом');
      return;
    }
    setSaving(true);
    try {
      await updateMenuItem(itemId, {
        categoryId: Number(editItemCatId),
        name: editItemName.trim(),
        price,
        description: editItemDesc.trim(),
        photoUrl: editItemPhoto.trim(),
        sort: Number(editItemSort) || 0,
      });
      setEditingItemId(null);
      await reload();
    } catch (err) {
      showTgAlert(err instanceof Error ? err.message : 'Ошибка сохранения блюда');
    } finally {
      setSaving(false);
    }
  }

  async function toggleItemField(item: MenuItem, field: 'isAvailable' | 'isHidden') {
    if (saving) return;
    setSaving(true);
    try {
      await updateMenuItem(item.id, { [field]: !item[field] });
      await reload();
    } catch (err) {
      showTgAlert(err instanceof Error ? err.message : 'Ошибка обновления блюда');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Layout user={user} showTabs={false} backTitle="К заказам">
      <div className="page-head">
        <h1>Редактор меню</h1>
      </div>

      {loading && <LoadingBox text="Загружаем меню…" />}
      {!loading && error && <ErrorBox message={error} onRetry={reload} />}

      {!loading && !error && data && (
        <div className="admin-menu-wrap">
          <section className="form-card">
            <h2 className="section-title">Категории</h2>
            <form className="inline-form" onSubmit={(e) => void handleCreateCategory(e)}>
              <input
                type="text"
                placeholder="Новая категория"
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
              />
              <input
                type="number"
                className="sort-input"
                placeholder="Сорт."
                value={newCatSort}
                onChange={(e) => setNewCatSort(e.target.value)}
              />
              <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
                Добавить
              </button>
            </form>

            <div className="card-list">
              {data.categories.map((cat) => (
                <div key={cat.id} className="admin-item-row">
                  {editingCatId === cat.id ? (
                    <div className="edit-stack">
                      <div className="inline-form">
                        <input
                          type="text"
                          value={editCatName}
                          onChange={(e) => setEditCatName(e.target.value)}
                        />
                        <input
                          type="number"
                          className="sort-input"
                          value={editCatSort}
                          onChange={(e) => setEditCatSort(e.target.value)}
                        />
                      </div>
                      <div className="row-actions">
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          disabled={saving}
                          onClick={() => void saveCategory(cat.id)}
                        >
                          Сохранить
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => setEditingCatId(null)}
                        >
                          Отмена
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div>
                        <strong>{cat.name}</strong>{' '}
                        <span className="muted small">#{cat.sort}</span>
                        {cat.isHidden && <span className="badge-muted">скрыта</span>}
                      </div>
                      <div className="row-actions">
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => startEditCategory(cat)}
                        >
                          Изм.
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          disabled={saving}
                          onClick={() => void toggleCategoryHidden(cat)}
                        >
                          {cat.isHidden ? 'Показать' : 'Скрыть'}
                        </button>
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          </section>

          <section className="form-card">
            <h2 className="section-title">Добавить блюдо</h2>
            <form className="edit-stack" onSubmit={(e) => void handleCreateItem(e)}>
              <select
                value={newItemCatId || String(data.categories[0]?.id ?? '')}
                onChange={(e) => setNewItemCatId(e.target.value)}
              >
                {data.categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <input
                type="text"
                placeholder="Название блюда *"
                value={newItemName}
                onChange={(e) => setNewItemName(e.target.value)}
              />
              <div className="inline-form">
                <input
                  type="number"
                  placeholder="Цена (₽) *"
                  min={0}
                  value={newItemPrice}
                  onChange={(e) => setNewItemPrice(e.target.value)}
                />
                <input
                  type="number"
                  className="sort-input"
                  placeholder="Сорт."
                  value={newItemSort}
                  onChange={(e) => setNewItemSort(e.target.value)}
                />
              </div>
              <textarea
                rows={2}
                placeholder="Описание состава"
                value={newItemDesc}
                onChange={(e) => setNewItemDesc(e.target.value)}
              />
              <input
                type="url"
                placeholder="Ссылка на фото (https://…)"
                value={newItemPhoto}
                onChange={(e) => setNewItemPhoto(e.target.value)}
              />
              <button type="submit" className="btn btn-primary" disabled={saving}>
                Создать блюдо
              </button>
            </form>
          </section>

          <section className="form-card">
            <h2 className="section-title">Блюда ({data.items.length})</h2>
            <div className="card-list">
              {data.items.map((item) => {
                const catName =
                  data.categories.find((c) => c.id === item.categoryId)?.name ?? '—';

                return (
                  <div key={item.id} className="admin-item-block">
                    {editingItemId === item.id ? (
                      <div className="edit-stack">
                        <select
                          value={editItemCatId}
                          onChange={(e) => setEditItemCatId(e.target.value)}
                        >
                          {data.categories.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          value={editItemName}
                          onChange={(e) => setEditItemName(e.target.value)}
                        />
                        <div className="inline-form">
                          <input
                            type="number"
                            min={0}
                            value={editItemPrice}
                            onChange={(e) => setEditItemPrice(e.target.value)}
                          />
                          <input
                            type="number"
                            className="sort-input"
                            value={editItemSort}
                            onChange={(e) => setEditItemSort(e.target.value)}
                          />
                        </div>
                        <textarea
                          rows={2}
                          value={editItemDesc}
                          onChange={(e) => setEditItemDesc(e.target.value)}
                        />
                        <input
                          type="url"
                          placeholder="https://…"
                          value={editItemPhoto}
                          onChange={(e) => setEditItemPhoto(e.target.value)}
                        />
                        <div className="row-actions">
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            disabled={saving}
                            onClick={() => void saveItem(item.id)}
                          >
                            Сохранить
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => setEditingItemId(null)}
                          >
                            Отмена
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="admin-item-head">
                          <div>
                            <strong>{item.name}</strong> · <span>{item.price} ₽</span>
                            <div className="muted small">
                              {catName} · сорт. {item.sort}
                            </div>
                          </div>
                          <div className="badge-group">
                            {!item.isAvailable && (
                              <span className="badge-warn">нет в наличии</span>
                            )}
                            {item.isHidden && <span className="badge-muted">скрыто</span>}
                          </div>
                        </div>
                        <div className="row-actions">
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => startEditItem(item)}
                          >
                            Редактировать
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            disabled={saving}
                            onClick={() => void toggleItemField(item, 'isAvailable')}
                          >
                            {item.isAvailable ? 'Нет в наличии' : 'Вернуть в наличие'}
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            disabled={saving}
                            onClick={() => void toggleItemField(item, 'isHidden')}
                          >
                            {item.isHidden ? 'Показать' : 'Скрыть'}
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}
    </Layout>
  );
}
