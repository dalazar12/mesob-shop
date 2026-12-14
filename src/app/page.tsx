import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import HomeShop from "@/components/HomeShop";
import type { Category, Product } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const sb = await createClient();
  const [{ data: products }, { data: categories }] = await Promise.all([
    sb.from("products").select("*").order("created_at", { ascending: false }),
    sb.from("categories").select("*").order("name"),
  ]);

  return (
    <div className="space-y-10">
      <section className="hero grid items-center gap-8 overflow-hidden rounded-3xl bg-gradient-to-br from-brand-dark via-brand to-emerald-700 p-8 text-white shadow-xl sm:p-12 lg:grid-cols-[1.3fr_1fr]">
        <div className="hero-text space-y-5">
          <h1 className="text-4xl font-extrabold leading-tight sm:text-5xl">መሶብ ገበያ: Ethiopian goods, delivered in Addis</h1>
          <p className="max-w-lg text-emerald-100">ጥተው ደስ ያልዎትን ይሸምቱ፣ ይደሰቱ። Pay in birr with Telebirr, CBE Birr or card.</p>
          <div className="flex flex-wrap gap-3">
            <Link href="#shop" className="btn !bg-brand-gold !text-stone-950">Shop now</Link>
            <Link href="/seller" className="btn-alt">Sell your products</Link>
          </div>
        </div>
        <div className="floating hidden grid-cols-2 gap-3 lg:grid">
          {["jebena", "habesha-kemis", "yeregachefe", "netela"].map((n) => (
            <img key={n} src={`/images/${n}.jpg`} alt="" className="aspect-square rounded-2xl object-cover shadow-lg transition duration-300 hover:scale-105 hover:rotate-2" />
          ))}
        </div>
      </section>
      <div className="ticker rounded-full bg-stone-900 py-3 font-semibold text-brand-gold" aria-hidden="true">
        <div>
          {[0, 1].map((n) => ["ቡና Coffee", "ጀበና Jebena", "መሶብ Mesob", "ነጠላ Netela", "የሀበሻ ቀሚስ Kemis", "Telebirr & Chapa", "Delivery in Addis"].map((w) => <span key={`${n}${w}`}>✦ {w}</span>))}
        </div>
      </div>
      <HomeShop products={(products as Product[] | null) ?? []} categories={(categories as Category[] | null) ?? []} />
    </div>
  );
}
