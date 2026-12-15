import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { etb, when } from "@/lib/format";
import ClearCart from "@/components/ClearCart";
import PrintButton from "@/components/PrintButton";

export default async function Receipt({ params, searchParams }: { params: Promise<{ ref: string }>; searchParams: Promise<{ paid?: string }> }) {
  const { ref } = await params;
  const { paid } = await searchParams;
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) redirect(`/login?next=/orders/${ref}`);

  const { data: order } = await sb.from("orders")
    .select("id,tx_ref,status,total,created_at,full_name,phone,sub_city,address,user_id,order_items(name,price,quantity),delivery_codes(code,delivered_at)")
    .eq("tx_ref", ref).eq("user_id", user.id).maybeSingle();
  if (!order) notFound();

  const code = [order.delivery_codes].flat()[0];
  const isPaid = ["paid", "shipped", "delivered"].includes(order.status);

  return (
    <div className="mx-auto max-w-xl space-y-5">
      {paid && isPaid && <ClearCart />}
      <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-lg">
        <p className={`text-sm font-bold uppercase tracking-wide ${isPaid ? "text-brand" : "text-amber-600"}`}>{isPaid ? "✓ Payment received" : "Payment pending"}</p>
        <h1 className="text-2xl font-extrabold">Receipt</h1>
        <p className="break-all text-sm text-stone-500">Order number {order.tx_ref}</p>
        <p className="text-sm text-stone-500">Ordered {when(order.created_at)} (Addis Ababa time)</p>

        <ul className="my-4 divide-y divide-stone-200">
          {order.order_items.map((i, n) => (
            <li key={n} className="flex justify-between gap-3 py-2 text-sm">
              <span>{i.quantity} × {i.name}</span>
              <span>{etb(Number(i.price) * i.quantity)}</span>
            </li>
          ))}
        </ul>
        <p className="flex justify-between text-lg font-extrabold"><span>Total</span><span>{etb(Number(order.total))}</span></p>

        <p className="mt-4 text-sm text-stone-600">Deliver to {order.full_name}, {order.sub_city}, {order.address}. Phone {order.phone}.</p>

        {isPaid && code && (
          <div className="mt-4 rounded-2xl border-2 border-dashed border-brand p-4 text-center">
            {code.delivered_at ? (
              <p className="font-semibold">Delivered {when(code.delivered_at)}</p>
            ) : (
              <>
                <p className="text-sm text-stone-600">Delivery code. Give it to the delivery person only when your product arrives.</p>
                <p className="text-4xl font-extrabold tracking-[0.3em] text-brand">{code.code}</p>
              </>
            )}
          </div>
        )}
      </div>
      <div className="no-print flex flex-wrap justify-center gap-3">
        <Link href="/" className="btn">Back to home</Link>
        <Link href="/orders" className="btn-alt">My orders</Link>
        <PrintButton />
      </div>
    </div>
  );
}
