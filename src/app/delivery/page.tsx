import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

async function confirm(formData: FormData) {
  "use server";
  const sb = await createClient();
  const { data, error } = await sb.rpc("confirm_delivery", {
    order_ref: String(formData.get("order") ?? ""),
    delivery_code: String(formData.get("code") ?? ""),
  });
  redirect(`/delivery?result=${encodeURIComponent(error ? "Could not check. Try again." : data)}`);
}

export default async function Delivery({ searchParams }: { searchParams: Promise<{ result?: string }> }) {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) redirect("/login?next=/delivery");
  const { result } = await searchParams;
  return (
    <form action={confirm} className="mx-auto max-w-md space-y-3">
      <h1 className="text-2xl font-bold">Confirm delivery</h1>
      <p className="text-stone-600">Ask the customer for the order number and 6-digit code before handing over the product.</p>
      {result && <p role="status" className="rounded-xl border border-stone-300 p-3 font-semibold">{result}</p>}
      <input name="order" required placeholder="Order number" className="input" />
      <input name="code" required inputMode="numeric" pattern="[0-9]{6}" maxLength={6} placeholder="6-digit code" className="input" />
      <button className="btn">Check code</button>
    </form>
  );
}
