"use client";

import { useState } from "react";
import ProductCard from "@/components/ProductCard";
import { useCart } from "@/lib/cart";
import type { Category, Product } from "@/lib/types";

export default function HomeShop({ products, categories }: { products: Product[]; categories: Category[] }) {
  const { add } = useCart();
  const [cat, setCat] = useState("");
  const [q, setQ] = useState("");
  const [added, setAdded] = useState("");
  const shown = products.filter((p) => (!cat || p.category_id === cat) && p.name.toLowerCase().includes(q.toLowerCase()));

  function quickAdd(p: Product) {
    add({ id: p.id, name: p.name, price: Number(p.price), image_url: p.image_url, stock: p.stock });
    setAdded(p.id);
    setTimeout(() => setAdded(""), 1200);
  }

  return (
    <section id="shop" className="scroll-mt-20 space-y-5">
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products" className="input !rounded-full" />
      <div className="flex gap-2 overflow-x-auto pb-1">
        {[{ id: "", name: "All" }, ...categories].map((c) => (
          <button key={c.id} onClick={() => setCat(c.id)} aria-pressed={cat === c.id} className={cat === c.id ? "btn" : "btn-alt"}>{c.name}</button>
        ))}
      </div>
      {shown.length === 0 && <p className="text-stone-500">No products match. Try another word or category.</p>}
      <div className="stagger grid grid-cols-2 gap-4 lg:grid-cols-4">
        {shown.map((p, i) => (
          <div key={p.id} style={{ "--i": Math.min(i, 10) } as React.CSSProperties} className="flex flex-col gap-2">
            <ProductCard p={p} />
            <button onClick={() => quickAdd(p)} disabled={p.stock === 0} className="btn mt-auto">
              {added === p.id ? "Added ✓" : "Add to cart"}
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}
