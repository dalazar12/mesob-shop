import Link from "next/link";
import type { Product } from "@/lib/types";
import { etb } from "@/lib/format";

export default function ProductCard({ p }: { p: Product }) {
  return (
    <Link href={`/products/${p.id}`} className="group overflow-hidden rounded-2xl border border-stone-200 bg-white transition duration-300 hover:-translate-y-1 hover:shadow-xl">
      <div className="aspect-square overflow-hidden bg-stone-100">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {p.image_url && <img src={p.image_url} alt={p.name} className="h-full w-full object-cover transition group-hover:scale-105" />}
      </div>
      <div className="p-4">
        <h3 className="font-semibold">{p.name}</h3>
        <div className="mt-1 flex items-center justify-between">
          <span className="font-bold text-brand">{etb(p.price)}</span>
          {p.stock === 0 && <span className="text-xs text-red-600">Out of stock</span>}
        </div>
      </div>
    </Link>
  );
}
