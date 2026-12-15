-- Начальная схема базы данных Supabase для Telegram Mini App «Шаверма»
-- Выполните этот скрипт в Supabase Dashboard -> SQL Editor

create table if not exists public.categories (
  id        serial primary key,
  name      text not null,
  sort      int not null default 0,
  is_hidden boolean not null default false
);

create table if not exists public.menu_items (
  id           serial primary key,
  category_id  int not null references public.categories(id) on delete restrict,
  name         text not null,
  description  text not null default '',
  photo_url    text not null default '',
  price        int not null check (price >= 0),
  is_available boolean not null default true,
  is_hidden    boolean not null default false,
  sort         int not null default 0
);

create table if not exists public.orders (
  id            serial primary key,
  tg_user_id    bigint not null,
  customer_name text not null,
  phone         text not null,
  delivery_type text not null check (delivery_type in ('delivery', 'pickup')),
  address       text not null default '',
  comment       text not null default '',
  status        text not null default 'new'
                check (status in ('new', 'accepted', 'cooking', 'delivering', 'done', 'cancelled')),
  total         int not null check (total >= 0),
  notify_error  text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table if not exists public.order_items (
  id       serial primary key,
  order_id int not null references public.orders(id) on delete cascade,
  item_id  int not null references public.menu_items(id) on delete restrict,
  name     text not null,
  price    int not null check (price >= 0),
  qty      int not null check (qty > 0)
);

create index if not exists idx_menu_items_category on public.menu_items(category_id, sort, id);
create index if not exists idx_orders_tg_user on public.orders(tg_user_id, created_at desc);
create index if not exists idx_orders_status on public.orders(status, created_at desc);
create index if not exists idx_order_items_order on public.order_items(order_id);

-- Включаем Row Level Security: прямой доступ из браузера по anon-ключу закрыт,
-- все операции выполняются исключительно через серверные функции Vercel с service_role.
alter table public.categories enable row level security;
alter table public.menu_items enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

-- Явно выдаём права роли service_role на таблицы и sequence в схеме public
grant usage on schema public to service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;

-- Атомарное создание заказа: проверка наличия, подсчёт суммы по актуальным ценам в БД,
-- запись в orders и снимок позиций в order_items в одной транзакции.
create or replace function public.create_order(
  p_tg_user_id    bigint,
  p_customer_name text,
  p_phone         text,
  p_delivery_type text,
  p_address       text,
  p_comment       text,
  p_items         jsonb
)
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  v_requested_count int;
  v_found_count     int;
  v_unavailable     text;
  v_total           int;
  v_order_id        int;
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'BAD_REQUEST:Корзина пуста' using errcode = 'P0001';
  end if;

  with req as (
    select
      (elem->>'itemId')::int as item_id,
      sum((elem->>'qty')::int)::int as qty
    from jsonb_array_elements(p_items) as elem
    group by (elem->>'itemId')::int
  )
  select
    count(*),
    count(m.id),
    string_agg(m.name, ', ') filter (where m.id is not null and not m.is_available),
    coalesce(sum(m.price * req.qty), 0)::int
  into
    v_requested_count,
    v_found_count,
    v_unavailable,
    v_total
  from req
  left join public.menu_items m
    on m.id = req.item_id
   and m.is_hidden = false;

  if v_requested_count = 0 then
    raise exception 'BAD_REQUEST:Корзина пуста' using errcode = 'P0001';
  end if;

  if v_found_count < v_requested_count then
    raise exception 'CONFLICT:Некоторые блюда больше не доступны в меню' using errcode = 'P0001';
  end if;

  if v_unavailable is not null then
    raise exception 'CONFLICT:Нет в наличии: %', v_unavailable using errcode = 'P0001';
  end if;

  insert into public.orders (
    tg_user_id,
    customer_name,
    phone,
    delivery_type,
    address,
    comment,
    status,
    total
  )
  values (
    p_tg_user_id,
    p_customer_name,
    p_phone,
    p_delivery_type,
    coalesce(p_address, ''),
    coalesce(p_comment, ''),
    'new',
    v_total
  )
  returning id into v_order_id;

  with req as (
    select
      (elem->>'itemId')::int as item_id,
      sum((elem->>'qty')::int)::int as qty
    from jsonb_array_elements(p_items) as elem
    group by (elem->>'itemId')::int
  )
  insert into public.order_items (order_id, item_id, name, price, qty)
  select v_order_id, m.id, m.name, m.price, req.qty
  from req
  join public.menu_items m on m.id = req.item_id;

  return v_order_id;
end;
$$;

revoke all on function public.create_order(bigint, text, text, text, text, text, jsonb) from public, anon, authenticated;
grant execute on function public.create_order(bigint, text, text, text, text, text, jsonb) to service_role;
