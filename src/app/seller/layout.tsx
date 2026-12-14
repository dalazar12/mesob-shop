import Link from "next/link";

export default function SellerLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="space-y-6">
      <nav className="flex flex-wrap items-center gap-2 rounded-2xl bg-stone-900 p-4 text-sm font-semibold text-white shadow-lg">
        <span className="mr-auto text-lg text-brand-gold">Seller Studio</span>
        <Link href="/seller" className="rounded-full px-3 py-1 hover:bg-white/10">Dashboard</Link>
        <Link href="/delivery" className="rounded-full px-3 py-1 hover:bg-white/10">Confirm delivery</Link>
        <Link href="/" className="rounded-full bg-brand-gold px-3 py-1 text-stone-950">Switch to buying</Link>
      </nav>
      <div className="rounded-3xl bg-stone-100 p-4 sm:p-6">{children}</div>
    </div>
  );
}
