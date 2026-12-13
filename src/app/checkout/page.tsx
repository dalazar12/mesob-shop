"use client";

import { useState } from "react";
import { useCart } from "@/lib/cart";
import { etb, SUB_CITIES, normalizePhone } from "@/lib/format";
import AddisSubcityMap from "@/components/AddisSubcityMap";

export default function Checkout() {
  const { items, total } = useCart();
  const [subCity, setSubCity] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"telebirr" | "chapa">("chapa");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErr("");
    const f = new FormData(e.currentTarget);
    const chosenSubCity = subCity || String(f.get("sub_city") || "");
    if (!chosenSubCity) return setErr("Please select a sub-city.");

    const phone = normalizePhone(String(f.get("phone")));
    if (!phone) {
      return setErr("Enter a valid Ethiopian phone number, e.g. 0911223344 or +251911223344.");
    }

    setBusy(true);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: items.map((i) => ({ id: i.id, qty: i.qty })),
          full_name: f.get("full_name"),
          phone,
          sub_city: chosenSubCity,
          address: f.get("address"),
          payment_method: paymentMethod,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErr(json.error || "Payment could not be started.");
        setBusy(false);
        return;
      }
      window.location.href = json.checkout_url;
    } catch {
      setErr("Could not reach the payment service. Please try again.");
      setBusy(false);
    }
  }

  if (!items.length) return <p>Your cart is empty.</p>;

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
      <form onSubmit={submit} className="space-y-4">
        <h1 className="text-2xl font-bold">Delivery details</h1>
        <input name="full_name" required placeholder="Full name" className="input" />
        <input
          name="phone"
          required
          placeholder="Phone: 09... or +251..."
          inputMode="tel"
          className="input"
        />
        <select
          name="sub_city"
          required
          className="input"
          value={subCity}
          onChange={(e) => setSubCity(e.target.value)}
        >
          <option value="" disabled>
            Sub-city
          </option>
          {SUB_CITIES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <AddisSubcityMap subCity={subCity} />

        <textarea
          name="address"
          required
          placeholder="Woreda, kebele, house number, landmark"
          rows={3}
          className="input"
        />
        <fieldset className="space-y-2">
          <legend className="text-sm font-semibold">Payment method</legend>
          <label className="flex items-center gap-2 rounded-xl border border-stone-200 bg-white p-3 text-sm">
            <input
              type="radio"
              name="payment_method"
              value="telebirr"
              checked={paymentMethod === "telebirr"}
              onChange={() => setPaymentMethod("telebirr")}
            />
            Telebirr
          </label>
          <label className="flex items-center gap-2 rounded-xl border border-stone-200 bg-white p-3 text-sm">
            <input
              type="radio"
              name="payment_method"
              value="chapa"
              checked={paymentMethod === "chapa"}
              onChange={() => setPaymentMethod("chapa")}
            />
            Chapa (All Banks)
          </label>
        </fieldset>
        {err && (
          <p role="alert" className="text-red-600">
            {err}
          </p>
        )}
        <button disabled={busy} className="btn">
          {busy
            ? `Redirecting to ${paymentMethod === "telebirr" ? "Telebirr" : "Chapa"}...`
            : `Pay ${etb(total)} with ${paymentMethod === "telebirr" ? "Telebirr" : "Chapa"}`}
        </button>
      </form>

      <aside className="space-y-2 rounded-2xl border border-stone-200 bg-white p-5 lg:self-start">
        {items.map((i) => (
          <div key={i.id} className="flex justify-between text-sm">
            <span>
              {i.qty} × {i.name}
            </span>
            <span>{etb(i.qty * i.price)}</span>
          </div>
        ))}
        <div className="flex justify-between border-t pt-2 font-bold">
          <span>Total</span>
          <span>{etb(total)}</span>
        </div>
      </aside>
    </div>
  );
}