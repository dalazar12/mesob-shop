import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { etb } from "@/lib/format";
import AddToCart from "@/components/AddToCart";
import type { Product } from "@/lib/types";

async function chat(formData: FormData) {
  "use server";
  const sb = await createClient();
  const id = String(formData.get("id"));
  const { data: { user } } = await sb.auth.getUser();
  if (!user) redirect(`/login?next=/products/${id}`);
  const { data, error } = await sb.rpc("start_conversation", { target_product: id });
  redirect(error ? `/products/${id}?chat=${encodeURIComponent(error.message.replace(/^.*?: /, ""))}` : `/messages/${data}`);
}

export default async function ProductPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ chat?: string }> }) {
  const { id } = await params;
  const { chat: chatNote } = await searchParams;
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
        {(p as Product & { seller_id?: string | null }).seller_id && (
          <form action={chat}>
            <input type="hidden" name="id" value={p.id} />
            <button className="btn-alt">💬 Chat with seller</button>
            {chatNote && <p role="alert" className="mt-2 text-sm text-stone-600">{chatNote}</p>}
          </form>
        )}
      </div>
    </div>
  );
}
