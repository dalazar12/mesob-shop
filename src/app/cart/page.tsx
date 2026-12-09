"use client";
import Link from "next/link";
import { Trash2 } from "lucide-react";
import { useCart } from "@/lib/cart";
import { etb } from "@/lib/format";

export default function CartPage() {
  const { items, total, setQty, remove } = useCart();
  if (!items.length) return <div className="py-16 text-center"><p className="mb-4 text-lg">Your cart is empty.</p><Link href="/products" className="btn">Browse products</Link></div>;
  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
      <div className="space-y-3">
        {items.map((i) => (
          <div key={i.id} className="flex items-center gap-4 rounded-2xl border border-stone-200 bg-white p-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {i.image_url && <img src={i.image_url} alt="" className="h-20 w-20 rounded-xl object-cover" />}
            <div className="flex-1">
              <p className="font-semibold">{i.name}</p>
              <p className="text-brand">{etb(i.price)}</p>
              <input type="number" min={1} max={i.stock} value={i.qty} onChange={(e) => setQty(i.id, +e.target.value || 1)} className="input mt-1 w-20" aria-label="Quantity" />
            </div>
            <button onClick={() => remove(i.id)} aria-label="Remove"><Trash2 className="h-5 w-5 text-stone-500" /></button>
          </div>
        ))}
      </div>
      <aside className="space-y-4 rounded-2xl border border-stone-200 bg-white p-5 lg:self-start">
        <div className="flex justify-between text-lg font-bold"><span>Total</span><span>{etb(total)}</span></div>
        <Link href="/checkout" className="btn w-full">Checkout</Link>
      </aside>
    </div>
  );
}
