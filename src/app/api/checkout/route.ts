import { NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { normalizePhone, SUB_CITIES } from "@/lib/format";

export async function POST(req: Request) {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please log in." }, { status: 401 });

  let payload: unknown;
  try {
    payload = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid checkout request." }, { status: 400 });
  }
  if (typeof payload !== "object" || payload === null || Array.isArray(payload)) {
    return NextResponse.json({ error: "Invalid checkout request." }, { status: 400 });
  }
  const body = payload as Record<string, unknown>;

  const phone = normalizePhone(String(body.phone ?? ""));
  const paymentMethod = body.payment_method === "telebirr" ? "telebirr" : "chapa";
  if (!Array.isArray(body.items) || !body.items.length) {
    return NextResponse.json({ error: "Please complete all delivery details." }, { status: 400 });
  }
  const items: { id: string; qty: number }[] = [];
  for (const rawItem of body.items) {
    if (typeof rawItem !== "object" || rawItem === null || Array.isArray(rawItem)) {
      return NextResponse.json({ error: "Invalid cart item." }, { status: 400 });
    }
    const item = rawItem as Record<string, unknown>;
    const id = typeof item.id === "string" ? item.id.trim() : "";
    const qty = Number(item.qty);
    if (!id || !Number.isSafeInteger(qty) || qty < 1) {
      return NextResponse.json({ error: "Invalid cart item." }, { status: 400 });
    }
    items.push({ id, qty });
  }
  const fullName = String(body.full_name ?? "").trim();
  const subCity = String(body.sub_city ?? "");
  const address = String(body.address ?? "").trim();
  if (!phone || !SUB_CITIES.includes(subCity) || !fullName || !address || !items.length)
    return NextResponse.json({ error: "Please complete all delivery details." }, { status: 400 });
  const chapaSecret = process.env.CHAPA_SECRET_KEY?.trim();
  if (!chapaSecret) {
    return NextResponse.json({ error: "Payment initialization is not configured." }, { status: 500 });
  }

  const itemIds = items.map((i) => i.id).filter(Boolean);
  const { data: products, error: prodErr } = await sb
    .from("products")
    .select("id,name,price,stock")
    .in("id", itemIds);

  if (prodErr) {
    return NextResponse.json({ error: `DB error: ${prodErr.message}` }, { status: 400 });
  }

  let total = 0;
  const lines = [];
  for (const i of items) {
    const p = products?.find((x) => String(x.id) === String(i.id));
    const qty = Math.floor(Number(i.qty));
    if (!p) {
      return NextResponse.json({ error: `Product not found in DB for cart id: ${String(i.id)}` }, { status: 400 });
    }
    if (!Number.isFinite(qty) || qty < 1 || qty > Number(p.stock)) {
      return NextResponse.json(
        { error: `"${p.name}" requested qty=${i.qty} (parsed=${qty}), available stock=${p.stock}` },
        { status: 400 }
      );
    }
    total += Number(p.price) * qty;
    lines.push({ product_id: p.id, name: p.name, price: p.price, quantity: qty });
  }

  const tx_ref = randomBytes(10).toString("hex");
  const db = createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false } }
  );
  const { data: order, error } = await db.from("orders").insert({
    user_id: user.id, tx_ref, total, full_name: fullName, phone, sub_city: subCity, address,
  }).select("id").single();
  if (error || !order) {
    return NextResponse.json({ error: `Could not create order: ${error?.message ?? "unknown"}` }, { status: 500 });
  }
  const { error: itemsError } = await db.from("order_items").insert(lines.map((line) => ({ ...line, order_id: order.id })));
  if (itemsError) {
    return NextResponse.json({ error: `Could not save order items: ${itemsError.message}` }, { status: 500 });
  }

  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "";
  const [first, ...rest] = fullName.split(" ");
  const urls = site.startsWith("https://")
    ? {
        callback_url: `${site}/api/webhooks/chapa`,
        return_url: `${site}/checkout/verify?tx_ref=${encodeURIComponent(tx_ref)}`,
      }
    : {};
  const r = await fetch("https://api.chapa.global/v2/payments/hosted", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${chapaSecret}`,
      "Content-Type": "application/json",
      "Idempotency-Key": tx_ref,
    },
    body: JSON.stringify({
      amount: Math.round(total * 100),
      currency: "ETB",
      merchant_reference: tx_ref,
      customer: {
        first_name: first,
        last_name: rest.join(" ") || first,
        email: user.email,
        phone_number: phone.replace("+251", "0"),
      },
      ...urls,
      meta: { order_id: order.id },
    }),
  });
  let j: { message?: unknown; data?: { checkout_url?: string } };
  try {
    j = await r.json();
  } catch {
    return NextResponse.json({ error: "Chapa returned an invalid initialization response." }, { status: 502 });
  }
  if (!r.ok || typeof j.data?.checkout_url !== "string" || !j.data.checkout_url) {
    return NextResponse.json(
      { error: `Chapa error: ${typeof j.message === "string" ? j.message : JSON.stringify(j.message ?? j)}` },
      { status: 502 }
    );
  }

  let paymentRef = tx_ref;
  try {
    const checkoutUrl = new URL(j.data.checkout_url);
    const lastSegment = checkoutUrl.pathname.split("/").filter(Boolean).pop();
    if (lastSegment) paymentRef = decodeURIComponent(lastSegment);
  } catch {
    return NextResponse.json({ error: "Chapa returned an invalid checkout URL." }, { status: 502 });
  }

  const { error: referenceError } = await db
    .from("orders")
    .update({ payment_ref: paymentRef })
    .eq("id", order.id);
  if (referenceError) {
    return NextResponse.json({ error: `Could not save payment reference: ${referenceError.message}` }, { status: 500 });
  }

  return NextResponse.json({ checkout_url: j.data.checkout_url, payment_method: paymentMethod });
}