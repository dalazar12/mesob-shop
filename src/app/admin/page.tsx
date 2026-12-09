import { redirect } from "next/navigation";
import { createClient, requireAdmin } from "@/lib/supabase/server";
import { etb } from "@/lib/format";
import { addProduct, updateProduct, deleteProduct, setOrderStatus } from "./actions";
import type { Category, Product } from "@/lib/types";

const STATUSES = ["pending", "paid", "shipped", "delivered", "cancelled"];
type Order = { id: string; status: string; total: number; full_name: string; phone: string; sub_city: string; created_at: string };

export default async function Admin() {
  if (!(await requireAdmin())) redirect("/");
  const sb = await createClient();
  const [{ data: products }, { data: orders }, { data: cats }] = await Promise.all([
    sb.from("products").select("*").order("created_at", { ascending: false }),
    sb.from("orders").select("*").order("created_at", { ascending: false }),
    sb.from("categories").select("*"),
  ]);
  const os = (orders as Order[] | null) ?? [];
  const revenue = os.filter((o) => ["paid", "shipped", "delivered"].includes(o.status)).reduce((s, o) => s + Number(o.total), 0);
  const catOpts = (cats as Category[] | null)?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>);

  const ProductFields = ({ p }: { p?: Product }) => (
    <>
      <input name="name" required defaultValue={p?.name} placeholder="Name" className="input" />
      <input name="price" required type="number" step="0.01" defaultValue={p?.price} placeholder="Price (ETB)" className="input" />
      <input name="stock" required type="number" defaultValue={p?.stock} placeholder="Stock" className="input" />
      <input name="image_url" defaultValue={p?.image_url ?? ""} placeholder="Image URL" className="input" />
      <select name="category_id" defaultValue={p?.category_id ?? ""} className="input"><option value="">No category</option>{catOpts}</select>
      <input name="description" defaultValue={p?.description ?? ""} placeholder="Description" className="input" />
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="featured" defaultChecked={p?.featured} />Featured</label>
    </>
  );
  return (
    <div className="space-y-10">
      <h1 className="text-3xl font-extrabold">Admin</h1>
      <div className="grid gap-4 sm:grid-cols-3">
        {[["Revenue", etb(revenue)], ["Orders", String(os.length)], ["Products", String(products?.length ?? 0)]].map(([k, v]) => (
          <div key={k} className="rounded-2xl border border-stone-200 bg-white p-5"><p className="text-stone-500">{k}</p><p className="text-2xl font-bold text-brand">{v}</p></div>
        ))}
      </div>

      <section>
        <h2 className="mb-3 text-xl font-bold">Orders</h2>
        <div className="space-y-2">
          {os.map((o) => (
            <form key={o.id} action={setOrderStatus} className="flex flex-wrap items-center gap-3 rounded-xl border border-stone-200 bg-white p-3 text-sm">
              <input type="hidden" name="id" value={o.id} />
              <span className="font-semibold">{o.full_name}</span><span>{o.phone}</span><span>{o.sub_city}</span>
              <span className="font-bold">{etb(o.total)}</span>
              <select name="status" defaultValue={o.status} className="input ml-auto w-36">{STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
              <button className="btn-alt">Update</button>
            </form>
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-xl font-bold">Add product</h2>
        <form action={addProduct} className="grid gap-3 rounded-2xl border border-stone-200 bg-white p-4 sm:grid-cols-2"><ProductFields /><button className="btn sm:col-span-2">Add product</button></form>
      </section>

      <section>
        <h2 className="mb-3 text-xl font-bold">Products</h2>
        <div className="space-y-3">
          {(products as Product[] | null)?.map((p) => (
            <div key={p.id} className="rounded-2xl border border-stone-200 bg-white p-4">
              <form action={updateProduct} className="grid gap-3 sm:grid-cols-2"><input type="hidden" name="id" value={p.id} /><ProductFields p={p} /><button className="btn">Save</button></form>
              <form action={deleteProduct} className="mt-2"><input type="hidden" name="id" value={p.id} /><button className="text-sm text-red-600 underline">Delete</button></form>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
