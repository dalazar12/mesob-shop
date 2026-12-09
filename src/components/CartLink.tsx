"use client";
import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { useCart } from "@/lib/cart";

export default function CartLink() {
  const { count } = useCart();
  return (
    <Link href="/cart" className="relative" aria-label="Cart">
      <ShoppingBag className="h-6 w-6" />
      {count > 0 && <span className="absolute -right-2 -top-2 grid h-5 min-w-5 place-items-center rounded-full bg-brand-gold px-1 text-xs font-bold">{count}</span>}
    </Link>
  );
}
