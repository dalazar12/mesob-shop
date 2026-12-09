"use client";
import { createContext, useContext, useEffect, useState, ReactNode } from "react";

export type CartItem = { id: string; name: string; price: number; image_url: string | null; stock: number; qty: number };
type Ctx = {
  items: CartItem[]; count: number; total: number;
  add: (i: Omit<CartItem, "qty">, qty?: number) => void;
  setQty: (id: string, qty: number) => void; remove: (id: string) => void; clear: () => void;
};
const CartCtx = createContext<Ctx | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    try { setItems(JSON.parse(localStorage.getItem("mesob-cart") || "[]")); } catch {}
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready) try { localStorage.setItem("mesob-cart", JSON.stringify(items)); } catch {}
  }, [items, ready]);

  const add: Ctx["add"] = (i, qty = 1) =>
    setItems((p) => {
      const f = p.find((x) => x.id === i.id);
      if (f) return p.map((x) => (x.id === i.id ? { ...x, qty: Math.min(x.qty + qty, i.stock) } : x));
      return [...p, { ...i, qty: Math.min(qty, i.stock) }];
    });
  const setQty = (id: string, qty: number) =>
    setItems((p) => p.map((x) => (x.id === id ? { ...x, qty: Math.max(1, Math.min(qty, x.stock)) } : x)));
  const remove = (id: string) => setItems((p) => p.filter((x) => x.id !== id));
  const clear = () => setItems([]);
  const count = items.reduce((s, i) => s + i.qty, 0);
  const total = items.reduce((s, i) => s + i.qty * i.price, 0);
  return <CartCtx.Provider value={{ items, count, total, add, setQty, remove, clear }}>{children}</CartCtx.Provider>;
}
export const useCart = () => {
  const c = useContext(CartCtx);
  if (!c) throw new Error("useCart outside CartProvider");
  return c;
};
