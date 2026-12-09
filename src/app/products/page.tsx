import { createClient } from "@/lib/supabase/server";
import ProductCard from "@/components/ProductCard";
import type { Category, Product } from "@/lib/types";

type SP = { q?: string; cat?: string; min?: string; max?: string };

export default async function Products({ searchParams }: { searchParams: Promise<SP> }) {
  const { q = "", cat = "", min = "", max = "" } = await searchParams;
  const sb = await createClient();
  const { data: cats } = await sb.from("categories").select("*").order("name");
  let query = sb.from("products").select("*");
  const c = (cats as Category[] | null)?.find((x) => x.slug === cat);
  if (c) query = query.eq("category_id", c.id);
  if (q) query = query.ilike("name", `%${q.replace(/[%,]/g, "")}%`);
  if (min && !isNaN(+min)) query = query.gte("price", +min);
  if (max && !isNaN(+max)) query = query.lte("price", +max);
  const { data, error } = await query;
  if (error) console.error("Products query error:", error);
  const products = (data as Product[] | null) ?? [];
  return (
    <div className="grid gap-8 md:grid-cols-[240px_1fr]">
      <form className="space-y-4 rounded-2xl border border-stone-200 bg-white p-4 md:self-start">
        <input name="q" defaultValue={q} placeholder="Search" className="input" />
        <select name="cat" defaultValue={cat} className="input">
          <option value="">All categories</option>
          {(cats as Category[] | null)?.map((x) => <option key={x.id} value={x.slug}>{x.name}</option>)}
        </select>
        <div className="flex gap-2">
          <input name="min" defaultValue={min} placeholder="Min ETB" inputMode="numeric" className="input" />
          <input name="max" defaultValue={max} placeholder="Max ETB" inputMode="numeric" className="input" />
        </div>
        <button className="btn w-full">Apply filters</button>
      </form>
      <div>
        <p className="mb-4 text-stone-500">{products.length} products</p>
        {products.length === 0 ? <p>No products match. Try different filters.</p> : (
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">{products.map((p) => <ProductCard key={p.id} p={p} />)}</div>
        )}
      </div>
    </div>
  );
}