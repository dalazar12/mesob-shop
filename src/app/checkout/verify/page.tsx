import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { etb, when } from "@/lib/format";
import { amountMatches, sendReceipt } from "@/lib/chapa";

const CONFIRMED_STATUSES = ["paid", "shipped", "delivered"];

export default async function Verify({ searchParams }: { searchParams: Promise<{ tx_ref?: string }> }) {
  const { tx_ref } = await searchParams;
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  const db = createAdminClient();
  const { data: order } = tx_ref ? await db.from("orders").select("*").eq("tx_ref", tx_ref).maybeSingle() : { data: null };
  if (!user || !order || order.user_id !== user.id) return <p>Order not found.</p>;

  let paid = CONFIRMED_STATUSES.includes(order.status);
  let reason = "";
  if (order.status === "pending") {
    const chapaSecret = process.env.CHAPA_SECRET_KEY?.trim();
    if (chapaSecret && order.payment_ref) {
      const r = await fetch(
        `https://api.chapa.global/v2/payments/${encodeURIComponent(order.payment_ref)}/verify`,
        { headers: { Authorization: `Bearer ${chapaSecret}` }, cache: "no-store" }
      );
      const j = await r.json().catch(() => ({}));
      reason = `Chapa says: ${j.data?.status ?? j.message ?? r.status}`;
      if (!r.ok || j.data?.status?.toUpperCase() !== "SUCCESS") console.error("Chapa verify", order.tx_ref, r.status, JSON.stringify(j));
      const matches = amountMatches(j.data, Number(order.total));
      if (j.data?.status?.toUpperCase() === "SUCCESS" && !matches) {
        reason = `Amount check failed: Chapa amount ${j.data.amount}, fee ${j.data.service_fee ?? 0}`;
        console.error("Chapa amount mismatch", order.tx_ref, order.total, JSON.stringify(j));
      }
      if (r.ok && j.data?.status?.toUpperCase() === "SUCCESS" && matches) {
        const { data: claimed } = await db.from("orders").update({ status: "paid" }).eq("id", order.id).eq("status", "pending").select("id");
        if (claimed?.length) {
          await sendReceipt(user.email, order);
          const { data: lines } = await db.from("order_items").select("product_id,quantity").eq("order_id", order.id);
          for (const l of lines ?? []) {
            const { data: p } = await db.from("products").select("stock").eq("id", l.product_id).single();
            if (p) await db.from("products").update({ stock: Math.max(0, p.stock - l.quantity) }).eq("id", l.product_id);
          }
        }
        paid = true;
      }
    }
  }
  if (paid) redirect(`/orders/${order.tx_ref}?paid=1`);
  return (

    <div className="py-16 text-center"><h1 className="text-3xl font-extrabold">Payment not confirmed</h1><p className="my-4">If you were charged, refresh this page in a minute.</p><p className="mb-4 text-sm text-stone-500">{reason}</p><div className="flex justify-center gap-3"><Link href="/cart" className="btn">Back to cart</Link><Link href="/" className="btn-alt">Back to home</Link></div></div>
  );
}
