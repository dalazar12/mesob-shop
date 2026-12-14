import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import SellerTools from "@/components/SellerTools";
import { etb, when } from "@/lib/format";
import type { Category, Product } from "@/lib/types";
import { addSellerProduct, becomeSeller, deleteSellerProduct, updateSellerProduct } from "./actions";

const CONFIRMED_STATUSES = ["paid", "shipped", "delivered"];

type Order = {
  id: string;
  status: string;
  full_name: string;
  phone: string;
  sub_city: string;
  address: string;
  created_at: string;
};

type OrderItem = {
  id: string;
  name: string;
  price: number;
  quantity: number;
  orders: Order | null;
};

export default async function SellerPage() {
  const sb = await createClient();
  const { data: { user }, error: authError } = await sb.auth.getUser();
  if (authError || !user) redirect("/login?next=/seller");

  const { data: profile, error: profileError } = await sb
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();
  if (profileError) throw new Error(`Could not verify account role: ${profileError.message}`);
  if (profile.role !== "seller" && profile.role !== "admin") {
    return (
      <div className="mx-auto max-w-md py-16 text-center">
        <h1 className="text-3xl font-extrabold">Sell on Mesob</h1>
        <p className="my-4 text-stone-600">Use this same account to shop and to sell your own products.</p>
        <form action={becomeSeller}><button className="btn">Start selling</button></form>
      </div>
    );
  }

  const productQuery = sb.from("products").select("*").order("created_at", { ascending: false });
  if (profile.role !== "admin") productQuery.eq("seller_id", user.id);

  const [{ data: products, error: productsError }, { data: categories, error: categoriesError }] =
    await Promise.all([
      productQuery,
      sb.from("categories").select("*").order("name"),
    ]);
  if (productsError) throw new Error(`Could not load products: ${productsError.message}`);
  if (categoriesError) throw new Error(`Could not load categories: ${categoriesError.message}`);

  const sellerProducts = (products as Product[] | null) ?? [];
  const productIds = sellerProducts.map((product) => product.id);
  let orderItems: OrderItem[] = [];
  if (productIds.length) {
    const { data, error } = await sb
      .from("order_items")
      .select("id,name,price,quantity,orders!inner(id,status,full_name,phone,sub_city,address,created_at),products!inner(seller_id)")
      .in("product_id", productIds)
      .order("created_at", { referencedTable: "orders", ascending: false });
    if (error) throw new Error(`Could not load orders: ${error.message}`);
    orderItems = (data as unknown as OrderItem[] | null) ?? [];
  }

  const stockValue = sellerProducts.reduce(
    (total, product) => total + Number(product.price) * Number(product.stock),
    0
  );
  const confirmedSales = orderItems
    .filter((item) => item.orders && CONFIRMED_STATUSES.includes(item.orders.status))
    .reduce((total, item) => total + Number(item.price) * Number(item.quantity), 0);

  const orders = new Map<string, { order: Order; items: OrderItem[] }>();
  for (const item of orderItems) {
    if (!item.orders) continue;
    const existing = orders.get(item.orders.id);
    if (existing) existing.items.push(item);
    else orders.set(item.orders.id, { order: item.orders, items: [item] });
  }

  const lowStock = sellerProducts.filter((p) => Number(p.stock) <= 3);
  const sold = new Map<string, number>();
  for (const i of orderItems) {
    if (i.orders && CONFIRMED_STATUSES.includes(i.orders.status)) sold.set(i.name, (sold.get(i.name) ?? 0) + Number(i.quantity));
  }
  const best = [...sold].sort((a, b) => b[1] - a[1]).slice(0, 5);

  const categoriesForForm = (categories as Category[] | null) ?? [];
  const ProductFields = ({ product }: { product?: Product }) => (
    <>
      <input name="name" required defaultValue={product?.name} placeholder="Product name" className="input" />
      <input name="price" required type="number" min="0" step="0.01" defaultValue={product?.price} placeholder="Price (ETB)" className="input" />
      <input name="stock" required type="number" min="0" step="1" defaultValue={product?.stock} placeholder="Stock quantity" className="input" />
      <label className="text-sm text-stone-600">Photo (JPG, PNG or WebP, up to 3 MB)
        <input name="photo" type="file" accept="image/jpeg,image/png,image/webp" className="input" />
      </label>
      <input name="image_url" type="url" defaultValue={product?.image_url ?? ""} placeholder="Image URL" className="input" />
      <input name="category" list="categories" maxLength={40} defaultValue={categoriesForForm.find((c) => c.id === product?.category_id)?.name ?? ""} placeholder="Category: pick one or type a new one" className="input" />
      <datalist id="categories">
        {categoriesForForm.map((category) => <option key={category.id} value={category.name} />)}
      </datalist>
      <textarea name="description" defaultValue={product?.description ?? ""} placeholder="Description" className="input min-h-24 sm:col-span-2" />
    </>
  );

  return (
    <div className="studio space-y-10">
      <div className="hero rounded-3xl bg-gradient-to-br from-brand-dark via-brand to-emerald-700 p-6 text-white">
        <p className="text-sm font-semibold uppercase tracking-wide text-emerald-100">Seller dashboard</p>
        <h1 className="mt-1 text-3xl font-extrabold">Manage your store</h1>
        <div className="mt-4 flex flex-wrap gap-2 text-sm">
          {[["add", "➕ Add product"], ["orders", "📦 Orders"], ["products", "🛍 My products"], ["tools", "🧮 Calculator"]].map(([id, label]) => (
            <a key={id} href={`#${id}`} className="rounded-full bg-white/15 px-4 py-2 font-semibold transition hover:scale-105 hover:bg-white/25">{label}</a>
          ))}
        </div>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ["Listed products", String(sellerProducts.length)],
          ["Stock value", etb(stockValue)],
          ["Confirmed sales", etb(confirmedSales)],
          ["Orders", String(orders.size)],
        ].map(([label, value]) => (
          <div key={label} className="rounded-2xl border border-stone-200 bg-white p-5">
            <p className="text-sm text-stone-500">{label}</p>
            <p className="mt-1 text-2xl font-bold text-brand">{value}</p>
          </div>
        ))}
      </section>

      {lowStock.length > 0 && (
        <p className="rounded-2xl border border-amber-400 p-4 text-sm"><b>⚠ Low stock:</b> {lowStock.map((p) => `${p.name} (${p.stock})`).join(", ")}</p>
      )}

      {best.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-xl font-bold">Best sellers</h2>
          {best.map(([name, qty]) => (
            <div key={name} className="text-sm">
              <p className="flex justify-between"><span>{name}</span><b>{qty} sold</b></p>
              <div className="grow-bar h-3 rounded-full bg-brand" style={{ width: `${(qty / best[0][1]) * 100}%` }} />
            </div>
          ))}
        </section>
      )}

      <section id="tools" className="scroll-mt-24">
        <h2 className="mb-3 text-xl font-bold">Calculator</h2>
        <SellerTools />
      </section>

      <section id="add" className="scroll-mt-24">
        <h2 className="mb-3 text-xl font-bold">Add a product</h2>
        <form action={addSellerProduct} className="grid gap-3 rounded-2xl border border-stone-200 bg-white p-4 sm:grid-cols-2">
          <ProductFields />
          <button className="btn sm:col-span-2">Add product</button>
        </form>
      </section>

      <section id="orders" className="scroll-mt-24">
        <h2 className="mb-3 text-xl font-bold">Orders</h2>
        {orders.size === 0 ? <p className="text-stone-500">No orders contain your products yet.</p> : (
          <div className="space-y-3">
            {[...orders.values()].map(({ order, items }) => (
              <article key={order.id} className="rounded-2xl border border-stone-200 bg-white p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-bold">{order.full_name}</h3>
                    <p className="text-sm text-stone-500">{when(order.created_at)}</p>
                    <p className="text-sm text-stone-600">{order.phone} · {order.sub_city} · {order.address}</p>
                  </div>
                  <span className="rounded-full bg-amber-50 px-3 py-1 text-sm font-semibold capitalize text-brand">{order.status}</span>
                </div>
                <ul className="mt-3 space-y-1 border-t border-stone-100 pt-3 text-sm">
                  {items.map((item) => (
                    <li key={item.id} className="flex justify-between gap-3">
                      <span>{item.name} × {item.quantity}</span>
                      <span className="font-semibold">{etb(Number(item.price) * Number(item.quantity))}</span>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        )}
      </section>

      <section id="products" className="scroll-mt-24">
        <h2 className="mb-3 text-xl font-bold">Your products</h2>
        {sellerProducts.length === 0 ? <p className="text-stone-500">You haven’t listed any products yet.</p> : (
          <div className="space-y-3">
            {sellerProducts.map((product) => (
              <div key={product.id} className="rounded-2xl border border-stone-200 bg-white p-4">
                <details>
                <summary className="flex cursor-pointer items-center gap-3">
                  {product.image_url && <img src={product.image_url} alt="" className="h-14 w-14 rounded-xl object-cover" />}
                  <span className="mr-auto font-bold">{product.name}<span className="block text-sm font-normal text-stone-500">{etb(Number(product.price))}, {product.stock} in stock</span></span>
                  <span className="btn-alt !text-sm">Edit</span>
                </summary>
                <form action={updateSellerProduct} className="mt-4 grid gap-3 sm:grid-cols-2">
                  <input type="hidden" name="id" value={product.id} />
                  <ProductFields product={product} />
                  <button className="btn sm:col-span-2">Save changes</button>
                </form>
                <form action={deleteSellerProduct} className="mt-3">
                  <input type="hidden" name="id" value={product.id} />
                  <button className="text-sm font-semibold text-red-600 underline">Delete product</button>
                </form>
                </details>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
