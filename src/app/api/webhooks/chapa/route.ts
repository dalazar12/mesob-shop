import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

type ChapaVerification = {
  message?: unknown;
  data?: {
    status?: string;
    amount?: number | string;
  };
};

const CONFIRMED_STATUSES = ["paid", "shipped", "delivered"];

async function extractPaymentReference(req: Request): Promise<string | null> {
  const rawBody = await req.text();
  let payload: Record<string, unknown>;
  try {
    const parsed: unknown = JSON.parse(rawBody);
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) return null;
    payload = parsed as Record<string, unknown>;
  } catch {
    payload = Object.fromEntries(new URLSearchParams(rawBody).entries());
  }

  const nested = payload.data;
  const nestedReference =
    typeof nested === "object" && nested !== null && !Array.isArray(nested)
      ? (() => {
          const nestedData = nested as Record<string, unknown>;
          return nestedData.payment_reference ?? nestedData.payment_ref ?? nestedData.reference ??
            nestedData.tx_ref ?? nestedData.merchant_reference;
        })()
      : undefined;
  const reference = payload.payment_reference ?? payload.payment_ref ?? payload.reference ??
    payload.tx_ref ?? payload.merchant_reference ?? nestedReference;
  return typeof reference === "string" && reference.trim() ? reference.trim() : null;
}

export async function POST(req: Request) {
  const callbackReference = await extractPaymentReference(req);
  if (!callbackReference) return NextResponse.json({ error: "Missing payment reference." }, { status: 400 });

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const chapaSecret = process.env.CHAPA_SECRET_KEY?.trim();
  if (!supabaseUrl || !serviceRoleKey || !chapaSecret) {
    return NextResponse.json({ error: "Payment verification is not configured." }, { status: 500 });
  }

  const db = createClient(supabaseUrl, serviceRoleKey, { auth: { persistSession: false } });

  let { data: order, error: orderError } = await db
    .from("orders")
    .select("id,tx_ref,payment_ref,total,status")
    .eq("payment_ref", callbackReference)
    .maybeSingle();
  if (orderError) {
    return NextResponse.json({ error: `Could not load order: ${orderError.message}` }, { status: 500 });
  }
  if (!order) {
    const result = await db
      .from("orders")
      .select("id,tx_ref,payment_ref,total,status")
      .eq("tx_ref", callbackReference)
      .maybeSingle();
    order = result.data;
    orderError = result.error;
  }
  if (orderError) {
    return NextResponse.json({ error: `Could not load order: ${orderError.message}` }, { status: 500 });
  }
  if (!order) return NextResponse.json({ error: "Order not found." }, { status: 404 });

  const paymentRef = order.payment_ref || callbackReference;
  let verificationResponse: Response;
  try {
    verificationResponse = await fetch(
      `https://api.chapa.global/v2/payments/${encodeURIComponent(paymentRef)}/verify`,
      { headers: { Authorization: `Bearer ${chapaSecret}` }, cache: "no-store" }
    );
  } catch {
    return NextResponse.json({ error: "Could not contact Chapa to verify payment." }, { status: 502 });
  }

  let verification: ChapaVerification;
  try {
    verification = await verificationResponse.json();
  } catch {
    return NextResponse.json({ error: "Chapa returned an invalid verification response." }, { status: 502 });
  }
  if (!verificationResponse.ok || verification.data?.status?.toUpperCase() !== "SUCCESS") {
    return NextResponse.json({ received: true, verified: false });
  }

  const paidAmount = Number(verification.data.amount);
  const expectedEtb = Number(order.total);
  const amountMatches =
    Number.isFinite(paidAmount) &&
    (paidAmount === Math.round(expectedEtb * 100) || Math.abs(paidAmount - expectedEtb) <= 0.01);
  if (!amountMatches) {
    return NextResponse.json({ error: "Verified payment amount does not match the order total." }, { status: 400 });
  }

  if (CONFIRMED_STATUSES.includes(order.status)) {
    return NextResponse.json({ received: true, alreadyPaid: true });
  }
  if (order.status !== "pending") {
    return NextResponse.json({ error: "Order is not awaiting payment." }, { status: 409 });
  }

  const { data: claimedOrder, error: updateError } = await db
    .from("orders")
    .update({ status: "paid" })
    .eq("id", order.id)
    .eq("status", "pending")
    .select("id")
    .maybeSingle();
  if (updateError) {
    return NextResponse.json({ error: `Could not confirm order: ${updateError.message}` }, { status: 500 });
  }
  if (!claimedOrder) {
    const { data: latestOrder, error: latestError } = await db
      .from("orders")
      .select("status")
      .eq("id", order.id)
      .single();
    if (latestError) {
      return NextResponse.json({ error: `Could not reload order: ${latestError.message}` }, { status: 500 });
    }
    if (CONFIRMED_STATUSES.includes(latestOrder.status)) {
      return NextResponse.json({ received: true, alreadyPaid: true });
    }
    return NextResponse.json({ error: "Order could not be claimed for payment." }, { status: 409 });
  }

  const { data: orderItems, error: itemsError } = await db
    .from("order_items")
    .select("product_id,quantity")
    .eq("order_id", order.id);
  if (itemsError) {
    return NextResponse.json({ error: `Could not load order items: ${itemsError.message}` }, { status: 500 });
  }

  const quantities = new Map<string, number>();
  for (const item of orderItems ?? []) {
    if (item.product_id) {
      quantities.set(item.product_id, (quantities.get(item.product_id) ?? 0) + Number(item.quantity));
    }
  }

  for (const [productId, quantity] of quantities) {
    const { data: product, error: productError } = await db
      .from("products")
      .select("stock")
      .eq("id", productId)
      .maybeSingle();
    if (productError) {
      return NextResponse.json({ error: `Could not load product stock: ${productError.message}` }, { status: 500 });
    }
    if (!product) continue;

    const { error: stockError } = await db
      .from("products")
      .update({ stock: Math.max(0, Number(product.stock) - quantity) })
      .eq("id", productId);
    if (stockError) {
      return NextResponse.json({ error: `Could not update product stock: ${stockError.message}` }, { status: 500 });
    }
  }

  return NextResponse.json({ received: true, verified: true, status: "paid" });
}
