create extension if not exists pgcrypto;

create table profiles (
  id uuid primary key references auth.users on delete cascade,
  full_name text,
  role text not null default 'customer' check (role in ('customer','buyer','seller','admin')),
  created_at timestamptz default now()
);
create function handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
declare requested_role text;
begin
  requested_role := case when new.raw_user_meta_data->>'role' in ('buyer','seller') then new.raw_user_meta_data->>'role' else 'customer' end;
  insert into profiles (id, full_name, role) values (new.id, new.raw_user_meta_data->>'full_name', requested_role);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function handle_new_user();

create function is_admin() returns boolean language sql security definer set search_path = public stable as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin');
$$;
create function is_seller() returns boolean language sql security definer set search_path = public stable as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'seller');
$$;

create table categories (id uuid primary key default gen_random_uuid(), name text not null, slug text unique not null);
create table products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  price numeric(12,2) not null check (price >= 0),
  stock int not null default 0 check (stock >= 0),
  image_url text,
  category_id uuid references categories on delete set null,
  seller_id uuid references profiles(id) on delete set null,
  featured boolean default false,
  created_at timestamptz default now()
);
create index products_seller_id_idx on products (seller_id);
create table orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users on delete set null,
  tx_ref text unique not null,
  payment_ref text,
  status text not null default 'pending' check (status in ('pending','paid','shipped','delivered','cancelled')),
  total numeric(12,2) not null,
  full_name text not null, phone text not null, sub_city text not null, address text not null,
  created_at timestamptz default now()
);
create unique index orders_payment_ref_idx on orders (payment_ref) where payment_ref is not null;
create table order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references orders on delete cascade,
  product_id uuid references products on delete set null,
  name text not null, price numeric(12,2) not null, quantity int not null check (quantity > 0)
);

create function seller_has_order(target_order_id uuid) returns boolean language sql security definer set search_path = public stable as $$
  select exists (
    select 1
    from order_items oi
    join products p on p.id = oi.product_id
    where oi.order_id = target_order_id and p.seller_id = auth.uid()
  );
$$;

alter table profiles enable row level security;
alter table categories enable row level security;
alter table products enable row level security;
alter table orders enable row level security;
alter table order_items enable row level security;

create policy "own profile" on profiles for select using (id = auth.uid() or is_admin());
create policy "read categories" on categories for select using (true);
create policy "admin categories" on categories for all using (is_admin()) with check (is_admin());
create policy "read products" on products for select using (true);
create policy "admin products" on products for all using (is_admin()) with check (is_admin());
create policy "seller manage own products" on products for all
  using (is_seller() and seller_id = auth.uid())
  with check (is_seller() and seller_id = auth.uid());
create policy "own orders" on orders for select using (user_id = auth.uid() or is_admin());
create policy "seller orders" on orders for select using (is_seller() and seller_has_order(id));
create policy "admin update orders" on orders for update using (is_admin());
create policy "own items" on order_items for select using (
  exists (select 1 from orders o where o.id = order_id and (o.user_id = auth.uid() or is_admin()))
  or exists (select 1 from products p where p.id = product_id and p.seller_id = auth.uid() and is_seller()));
-- Inserts into orders/order_items and payment updates are done server-side with the service-role key.

insert into categories (name, slug) values ('Coffee','coffee'),('Home','home'),('Fashion','fashion'),('Electronics','electronics');
insert into products (name, description, price, stock, category_id, featured, image_url)
select p.n, p.d, p.pr, p.s, c.id, p.f, p.img from (values
 ('Yirgacheffe Coffee 500g','Washed, floral and citrus notes.',650,40,'coffee',true,'https://images.unsplash.com/photo-1447933601403-0c6688de566e?w=800'),
 ('Jebena Coffee Pot','Traditional clay jebena.',900,15,'coffee',true,'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=800'),
 ('Handwoven Gabi Blanket','Soft cotton, handwoven.',3200,8,'home',true,'https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?w=800'),
 ('Habesha Kemis','Embroidered cotton dress.',4500,6,'fashion',false,'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?w=800'),
 ('Wireless Earbuds','Bluetooth 5.3, 24h battery.',2800,25,'electronics',true,'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=800'),
 ('Power Bank 20000mAh','Fast charging, two ports.',2200,30,'electronics',false,'https://images.unsplash.com/photo-1609091839311-d5365f9ff1c5?w=800')
) as p(n,d,pr,s,slug,f,img) join categories c on c.slug = p.slug;
