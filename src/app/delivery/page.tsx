import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

async function confirm(formData: FormData) {
  "use server";
  const sb = await createClient();
  const { data, error } = await sb.rpc("confirm_delivery", {
    order_ref: String(formData.get("order") ?? ""),
    delivery_code: String(formData.get("code") ?? ""),
  });
  redirect(`/delivery?result=${encodeURIComponent(error ? "Could not check. Try again." : data)}&ref=${encodeURIComponent(String(formData.get("order") ?? "").trim())}`);
}

export default async function Delivery({ searchParams }: { searchParams: Promise<{ result?: string; ref?: string }> }) {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) redirect("/login?next=/delivery");
  const { result, ref } = await searchParams;
  const { data: order } = ref && result?.startsWith("OK")
    ? await sb.from("orders").select("full_name,phone,sub_city,address,order_items(name,quantity)").eq("tx_ref", ref).maybeSingle()
    : { data: null };
  return (
    <form action={confirm} className="mx-auto max-w-md space-y-3">
      <h1 className="text-2xl font-bold">Confirm delivery</h1>
      <p className="text-stone-600">Ask the customer for the order number and 6-digit code before handing over the product.</p>
      {result && <p role="status" className="rounded-xl border border-stone-300 p-3 font-semibold">{result}</p>}
      {order && (
        <div className="rounded-xl border border-stone-300 p-3 text-sm">
          <p className="font-semibold">Hand over to {order.full_name}, phone {order.phone}</p>
          <p>{order.sub_city}, {order.address}</p>
          <ul className="mt-2 list-disc pl-5">{order.order_items.map((i, n) => <li key={n}>{i.quantity} × {i.name}</li>)}</ul>
        </div>
      )}
      <input name="order" required placeholder="Order number" className="input" />
      <input name="code" required inputMode="numeric" pattern="[0-9]{6}" maxLength={6} placeholder="6-digit code" className="input" />
      <button className="btn">Check code</button>
    </form>
  );
}
