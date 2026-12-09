alter table orders add column if not exists payment_ref text;
create unique index if not exists orders_payment_ref_idx on orders (payment_ref) where payment_ref is not null;
