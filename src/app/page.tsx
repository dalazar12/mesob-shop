import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { etb } from "@/lib/format";

export const dynamic = "force-dynamic";

const QUICK_CATEGORIES = [
  {
    title: "Traditional Clothing",
    desc: "Handwoven Habesha kemis & netela",
    href: "/products?category=Clothing",
    badge: "Handcrafted",
    accent: "from-emerald-500/15 to-teal-500/5 border-emerald-200/80",
  },
  {
    title: "Ethiopian Coffee & Jebena",
    desc: "Yirgacheffe beans & clay coffee pots",
    href: "/products?category=Coffee",
    badge: "Fresh Roast",
    accent: "from-amber-500/15 to-orange-500/5 border-amber-200/80",
  },
  {
    title: "Mesob & Home Decor",
    desc: "Woven baskets & cultural table pieces",
    href: "/products?category=Home",
    badge: "Artisan Made",
    accent: "from-rose-500/15 to-amber-500/5 border-rose-200/80",
  },
];

export default async function HomePage() {
  const sb = await createClient();
  const { data: products } = await sb
    .from("products")
    .select("id,name,price,image_url,category,stock")
    .order("id", { ascending: false })
    .limit(6);

  return (
    <div className="space-y-12">
      {/* Rich Colored Hero Section */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-950 via-emerald-900 to-stone-900 px-6 py-12 text-white shadow-xl sm:px-12 sm:py-16">
        {/* Decorative warm glow */}
        <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-amber-400/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-emerald-400/15 blur-3xl" />

        <div className="relative grid items-center gap-8 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="space-y-5">
            <span className="inline-flex items-center gap-2 rounded-full border border-amber-400/30 bg-amber-400/15 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-amber-200">
              <img
                src="/images/mesobing.jpg"
                alt="Mesob logo"
                className="h-4 w-4 rounded-full object-cover ring-1 ring-amber-300"
              />
              መሶብ ገበያ · Addis Ababa Marketplace
            </span>

            <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-5xl sm:leading-[1.15]">
              Authentic Ethiopian goods delivered across{" "}
              <span className="text-amber-300">Addis Ababa.</span>
            </h1>

            <p className="text-lg font-medium text-emerald-200 sm:text-xl">
              ጥተው ደስ ያልዎትን ይሸምቱ.....ይደሰቱ.....
            </p>

            <p className="max-w-xl text-sm leading-relaxed text-stone-300 sm:text-base">
              Browse curated local products and pay seamlessly in ETB with Telebirr, CBE Birr, or card via Chapa.
            </p>

            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/products"
                className="inline-flex items-center gap-2 rounded-full bg-amber-400 px-6 py-3 text-sm font-bold text-stone-950 shadow-md transition hover:bg-amber-300"
              >
                Start shopping →
              </Link>
              <Link
                href="/products?featured=1"
                className="inline-flex items-center rounded-full border border-white/25 bg-white/10 px-6 py-3 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/20"
              >
                Browse catalog
              </Link>
            </div>
          </div>

          {/* Right visual showcase card */}
          <div className="hidden lg:block">
            <div className="relative mx-auto max-w-xs rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-md">
              <img
                src="/images/mesobing.jpg"
                alt="Mesob cultural craftsmanship"
                className="aspect-[4/3] w-full rounded-xl object-cover shadow-lg"
              />
              <div className="mt-3 flex items-center justify-between text-xs text-emerald-100">
                <span className="font-semibold text-amber-300">11 Sub-Cities Delivery</span>
                <span>ETB · Chapa Secured</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Products OR Interactive Shop Explorer */}
      <section className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-stone-900">
              {products?.length ? "Featured products" : "Explore the Mesob Collection"}
            </h2>
            <p className="text-sm text-stone-500">
              {products?.length
                ? "Handpicked items ready for same-day & next-day delivery"
                : "Jump straight into our curated categories or open the full shop"}
            </p>
          </div>
          <Link
            href="/products"
            className="inline-flex items-center gap-1.5 rounded-full bg-emerald-900 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-800"
          >
            Go to Shop →
          </Link>
        </div>

        {products?.length ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((p) => (
              <Link
                key={p.id}
                href={`/products/${p.id}`}
                className="group overflow-hidden rounded-2xl border border-stone-200 bg-white transition duration-200 hover:-translate-y-1 hover:border-emerald-400 hover:shadow-lg"
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-stone-100">
                  {p.image_url ? (
                    <img
                      src={p.image_url}
                      alt={p.name}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                  ) : null}
                </div>
                <div className="space-y-1 p-4">
                  <p className="text-xs font-semibold text-emerald-800">{p.category || "Mesob"}</p>
                  <h3 className="font-semibold text-stone-900">{p.name}</h3>
                  <p className="font-bold text-amber-800">{etb(Number(p.price))}</p>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="space-y-6">
            <div className="grid gap-5 sm:grid-cols-3">
              {QUICK_CATEGORIES.map((cat) => (
                <Link
                  key={cat.title}
                  href={cat.href}
                  className={`group flex flex-col justify-between rounded-2xl border bg-gradient-to-br ${cat.accent} bg-white p-6 transition duration-200 hover:-translate-y-1 hover:shadow-md`}
                >
                  <div className="space-y-2">
                    <span className="inline-block rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-stone-800 shadow-xs">
                      {cat.badge}
                    </span>
                    <h3 className="text-lg font-bold text-stone-900 group-hover:text-emerald-900">
                      {cat.title}
                    </h3>
                    <p className="text-sm text-stone-600">{cat.desc}</p>
                  </div>
                  <span className="mt-5 inline-flex items-center text-sm font-bold text-emerald-900 transition-transform group-hover:translate-x-1">
                    Browse category →
                  </span>
                </Link>
              ))}
            </div>

            <div className="flex flex-col items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-emerald-950 via-emerald-900 to-teal-900 px-6 py-7 text-white shadow-md sm:flex-row">
              <div>
                <h3 className="text-lg font-bold text-amber-300">Ready to see everything in stock?</h3>
                <p className="text-sm text-emerald-100">
                  Filter by category, search items, and choose your Addis Ababa sub-city at checkout.
                </p>
              </div>
              <Link
                href="/products"
                className="shrink-0 rounded-full bg-amber-400 px-6 py-3 text-sm font-bold text-stone-950 shadow transition hover:bg-amber-300"
              >
                Go to Shop →
              </Link>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}