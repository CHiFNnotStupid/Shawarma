-- Тестовые данные меню для первичного наполнения Supabase
-- Выполните в Supabase Dashboard -> SQL Editor после 001_init.sql

insert into public.categories (name, sort, is_hidden)
select v.name, v.sort, false
from (values
  ('Классическая шаверма', 10),
  ('Авторская на мангале', 20),
  ('Напитки и соусы', 30)
) as v(name, sort)
where not exists (select 1 from public.categories c where c.name = v.name);

insert into public.menu_items (category_id, name, description, photo_url, price, is_available, is_hidden, sort)
select
  c.id,
  v.name,
  v.description,
  v.photo_url,
  v.price,
  v.is_available,
  false,
  v.sort
from (values
  ('Классическая шаверма', 'Классическая с курицей', 'Сочное куриное филе на вертеле, свежие огурцы и томаты, капуста, фирменный чесночный соус в хрустящем лаваше.', 'https://images.unsplash.com/photo-1626700051175-6818013e1d4f?auto=format&fit=crop&w=800&q=80', 290, true, 10),
  ('Классическая шаверма', 'Сырная XXL', 'Двойная порция курицы гриль, расплавленный чеддер, моцарелла, хрустящий картофель фри и сливочный соус.', 'https://images.unsplash.com/photo-1529006557810-274b9b2fc783?auto=format&fit=crop&w=800&q=80', 390, true, 20),
  ('Классическая шаверма', 'На тарелке', 'Подаётся без лаваша на тёплой лепёшке с картофелем фри, маринованным луком и двумя соусами.', 'https://images.unsplash.com/photo-1561651823-34feb02250e4?auto=format&fit=crop&w=800&q=80', 430, true, 30),
  ('Авторская на мангале', 'Острая мексиканская с халапеньо', 'Курица гриль, перец халапеньо, кукуруза, красная фасоль, томатная сальса и пикантный соус чили.', 'https://images.unsplash.com/photo-1644704170910-a0cdf183649b?auto=format&fit=crop&w=800&q=80', 360, true, 10),
  ('Авторская на мангале', 'С говядиной и гранатовым соусом', 'Мраморная говядина с дымком, свежая зелень, красный лук, томаты и соус наршараб.', 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=800&q=80', 460, false, 20),
  ('Напитки и соусы', 'Айран домашний 0.3 л', 'Освежающий кисломолочный напиток с мятой и укропом, идеально к горячей шаверме.', '', 110, true, 10),
  ('Напитки и соусы', 'Чесночный соус 50 г', 'Фирменный сливочно-чесночный соус собственного приготовления.', '', 50, true, 20)
) as v(cat_name, name, description, photo_url, price, is_available, sort)
join public.categories c on c.name = v.cat_name
where not exists (select 1 from public.menu_items m where m.name = v.name);
