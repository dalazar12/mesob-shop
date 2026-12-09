import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { etb } from "@/lib/format";
import AddToCart from "@/components/AddToCart";
import type { Product } from "@/lib/types";

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const sb = await createClient();
  const { data } = await sb.from("products").select("*").eq("id", id).maybeSingle();
  if (!data) notFound();
  const p = data as Product;
  return (
    <div className="grid gap-10 md:grid-cols-2">
      <div className="aspect-square overflow-hidden rounded-3xl bg-stone-100">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {p.image_url && <img src={p.image_url} alt={p.name} className="h-full w-full object-cover" />}
      </div>
      <div className="space-y-5">
        <h1 className="text-3xl font-extrabold">{p.name}</h1>
        <p className="text-3xl font-bold text-brand">{etb(p.price)}</p>
        <p className="text-stone-600">{p.description}</p>
        <p className={p.stock > 0 ? "text-green-700" : "text-red-600"}>{p.stock > 0 ? `${p.stock} in stock` : "Out of stock"}</p>
        <AddToCart p={p} />
      </div>
    </div>
  );
}
