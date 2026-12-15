import { createClient } from "@supabase/supabase-js";
import { etb, when } from "@/lib/format";

/** Chapa may report the amount in birr or cents, with or without its fee added. */
export function amountMatches(data: { amount?: unknown; service_fee?: unknown } | undefined, total: number) {
  const amount = Number(data?.amount);
  const fee = Number(data?.service_fee) || 0;
  const cents = Math.round(total * 100);
  return [amount, amount - fee, amount * 100, (amount - fee) * 100].some((v) => Math.abs(v - cents) < 1);
}

/** Sends a receipt through Resend. Does nothing until RESEND_API_KEY is set. */
export async function sendReceipt(to: string | undefined, order: { tx_ref: string; total: number; created_at: string }) {
  const key = process.env.RESEND_API_KEY?.trim();
  if ((!key && !process.env.BREVO_API_KEY) || !to) return;
  try {
    const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);
    const { data } = await db.from("orders").select("delivery_codes(code)").eq("tx_ref", order.tx_ref).maybeSingle();
    const code = [data?.delivery_codes].flat()[0]?.code;
    const text = `Thank you! We received your payment.\nAmount: ${etb(Number(order.total))}\nOrder: ${order.tx_ref}\nOrdered: ${when(order.created_at)}\nConfirmed: ${when(new Date().toISOString())} (Addis Ababa)${code ? `\nDelivery code: ${code}\nGive it to the delivery person only when your product arrives.` : ""}`;
    const from = process.env.EMAIL_FROM || "Mesob Shop <onboarding@resend.dev>";
    const brevoKey = process.env.BREVO_API_KEY?.trim();
    const res = brevoKey
      ? await fetch("https://api.brevo.com/v3/smtp/email", {
          method: "POST",
          headers: { "api-key": brevoKey, "Content-Type": "application/json" },
          body: JSON.stringify({
            sender: { name: from.match(/^(.*?)\s*</)?.[1] || "Mesob Shop", email: from.match(/<(.+)>/)?.[1] || from },
            to: [{ email: to }],
            subject: "Payment received - Mesob Shop",
            textContent: text,
          }),
        })
      : await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
          body: JSON.stringify({ from, to, subject: "Payment received - Mesob Shop", text }),
        });
    if (!res.ok) console.error("Receipt email failed", res.status, await res.text());
  } catch (e) {
    console.error("Receipt email failed", e);
  }
}
