"use client";

import { useState } from "react";
import { etb } from "@/lib/format";

const KEYS = ["C", "⌫", "%", "÷", "7", "8", "9", "×", "4", "5", "6", "−", "1", "2", "3", "+", "0", "00", ".", "="];
const OPS: Record<string, (a: number, b: number) => number> = { "+": (a, b) => a + b, "−": (a, b) => a - b, "×": (a, b) => a * b, "÷": (a, b) => a / b };

function Calculator() {
  const [shown, setShown] = useState("0");
  const [stored, setStored] = useState<{ n: number; op: string } | null>(null);
  const [fresh, setFresh] = useState(true);

  function press(k: string) {
    const n = Number(shown);
    const result = () => {
      if (!stored) return n;
      const r = OPS[stored.op](stored.n, n);
      return Number.isFinite(r) ? Math.round(r * 1e8) / 1e8 : 0;
    };
    if (k === "C") { setShown("0"); setStored(null); setFresh(true); }
    else if (k === "⌫") setShown(shown.slice(0, -1) || "0");
    else if (k === "%") setShown(String(n / 100));
    else if (k === "=") { setShown(String(result())); setStored(null); setFresh(true); }
    else if (OPS[k]) {
      const value = fresh && stored ? stored.n : result();
      setStored({ n: value, op: k }); setShown(String(value)); setFresh(true);
    } else if (!(k === "." && !fresh && shown.includes("."))) {
      setShown(fresh || shown === "0" ? (k === "." ? "0." : k === "00" ? "0" : k) : shown + k);
      setFresh(false);
    }
  }

  return (
    <div className="rounded-3xl bg-stone-900 p-4 text-white shadow-xl">
      <p className="h-5 text-right text-sm text-stone-400">{stored ? `${stored.n} ${stored.op}` : ""}</p>
      <output aria-live="polite" className="mb-3 block overflow-x-auto text-right text-4xl font-bold">{shown}</output>
      <div className="grid grid-cols-4 gap-2">
        {KEYS.map((k) => (
          <button key={k} type="button" onClick={() => press(k)} className={`rounded-2xl py-3 text-lg font-semibold transition hover:-translate-y-0.5 active:scale-90 ${k === "=" ? "bg-brand-gold text-stone-950" : OPS[k] ? "bg-brand" : "bg-white/10 hover:bg-white/20"}`}>{k}</button>
        ))}
      </div>
    </div>
  );
}

function Profit() {
  const [v, setV] = useState({ cost: "", price: "", qty: "1", fee: "" });
  const sales = Number(v.price) * Number(v.qty);
  const fee = (sales * Number(v.fee)) / 100;
  const profit = sales - fee - Number(v.cost) * Number(v.qty);
  const margin = sales > 0 ? (profit / sales) * 100 : 0;
  const fields = [["cost", "Cost per item (ETB)"], ["price", "Selling price (ETB)"], ["qty", "Quantity"], ["fee", "Payment fee %"]] as const;

  return (
    <div className="space-y-3 rounded-3xl border border-stone-200 bg-white p-4 shadow-xl">
      <h3 className="font-bold">Profit calculator</h3>
      {fields.map(([key, label]) => (
        <label key={key} className="block text-sm text-stone-600">{label}
          <input type="number" min="0" value={v[key]} onChange={(e) => setV({ ...v, [key]: e.target.value })} className="input" />
        </label>
      ))}
      <p className="text-sm text-stone-500">Sales {etb(sales)}, fee {etb(fee)}</p>
      <p className={`text-3xl font-extrabold ${profit < 0 ? "text-red-600" : "text-brand"}`}>{profit < 0 ? "Loss" : "Profit"} {etb(Math.abs(profit))}</p>
      <div className="h-3 overflow-hidden rounded-full bg-stone-200">
        <div className="h-full rounded-full bg-brand transition-all duration-500" style={{ width: `${Math.max(0, Math.min(margin, 100))}%` }} />
      </div>
      <p className="text-sm text-stone-500">Margin {margin.toFixed(1)}%</p>
    </div>
  );
}

export default function SellerTools() {
  return <div className="grid gap-4 md:grid-cols-2"><Calculator /><Profit /></div>;
}
