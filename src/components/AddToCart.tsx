"use client";
import { useState } from "react";
import { Minus, Plus } from "lucide-react";
import { useCart } from "@/lib/cart";
import type { Product } from "@/lib/types";

export default function AddToCart({ p }: { p: Product }) {
  const { add } = useCart();
  const [qty, setQty] = useState(1);
  const [done, setDone] = useState(false);
  if (p.stock === 0) return <button className="btn" disabled>Out of stock</button>;
  return (
    <div className="flex flex-wrap items-center gap-4">
      <div className="flex items-center rounded-full border border-stone-300 bg-white">
        <button aria-label="Less" className="p-3" onClick={() => setQty((q) => Math.max(1, q - 1))}><Minus className="h-4 w-4" /></button>
        <span className="w-8 text-center font-semibold">{qty}</span>
        <button aria-label="More" className="p-3" onClick={() => setQty((q) => Math.min(p.stock, q + 1))}><Plus className="h-4 w-4" /></button>
      </div>
      <button className="btn" onClick={() => { add({ id: p.id, name: p.name, price: p.price, image_url: p.image_url, stock: p.stock }, qty); setDone(true); setTimeout(() => setDone(false), 1500); }}>
        {done ? "Added" : "Add to cart"}
      </button>
    </div>
  );
}
