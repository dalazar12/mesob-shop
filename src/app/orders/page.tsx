import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { etb, when } from "@/lib/format";

export default async function Orders() {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) redirect("/login?next=/orders");
  const { data: orders } = await sb.from("orders").select("id,tx_ref,status,total,created_at")
    .eq("user_id", user.id).order("created_at", { ascending: false });

  return (
    <div className="space-y-3">
      <h1 className="text-2xl font-bold">My orders</h1>
      {!orders?.length && <p className="text-stone-500">No orders yet. <Link href="/products" className="underline">Start shopping</Link></p>}
      {orders?.map((o) => (
        <div key={o.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white p-4">
          <div>
            <p className="font-bold">{etb(Number(o.total))}</p>
            <p className="text-sm text-stone-500">{when(o.created_at)}</p>
          </div>
          <span className="text-sm font-semibold capitalize text-brand">{o.status}</span>
          {o.status === "pending" && <Link href={`/checkout/verify?tx_ref=${o.tx_ref}`} className="btn-alt">Check payment</Link>}
        </div>
      ))}
    </div>
  );
}
