import Link from "next/link";
import { redirect } from "next/navigation";
import { Search, User, LogOut } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import CartLink from "./CartLink";
import ThemeToggle from "./ThemeToggle";

export default async function Header() {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  let isAdmin = false;
  if (user) {
    const { data } = await sb.from("profiles").select("role").eq("id", user.id).single();
    isAdmin = data?.role === "admin";
  }
  async function signOut() {
    "use server";
    const s = await createClient();
    await s.auth.signOut();
    redirect("/");
  }
  return (
    <header className="sticky top-0 z-30 border-b border-stone-200/90 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 sm:px-6">
        <Link href="/" className="group inline-flex shrink-0 items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl bg-amber-50/80 ring-1 ring-amber-900/15 transition-transform duration-200 group-hover:scale-105">
            <img
              src="/images/mesobing.jpg"
              alt="Mesob Shop Logo"
              className="h-9 w-9 object-contain mix-blend-multiply select-none"
            />
          </div>
          <span className="text-xl font-extrabold tracking-tight text-brand transition-colors group-hover:opacity-90">
            Mesob<span className="text-brand-gold">.</span>
          </span>
        </Link>

        <form action="/products" className="relative ml-auto hidden max-w-sm flex-1 sm:block">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input
            type="search"
            name="q"
            placeholder="Search products"
            className="h-10 w-full rounded-full border border-stone-200 bg-stone-50/80 pl-10 pr-4 text-sm text-stone-900 placeholder:text-stone-400 outline-none transition-colors focus:border-brand focus:bg-white"
          />
        </form>

        <nav className="ml-auto flex shrink-0 items-center gap-3.5 text-sm font-medium text-stone-700 sm:ml-0">
          <Link href="/products" className="transition-colors hover:text-brand">
            Shop
          </Link>
          <Link href="/seller" className="transition-colors hover:text-brand">
            Sell
          </Link>
          {user && (
            <Link href="/messages" className="transition-colors hover:text-brand">
              Messages
            </Link>
          )}
          {user && (
            <Link href="/orders" className="transition-colors hover:text-brand">
              Orders
            </Link>
          )}
          {isAdmin && (
            <Link
              href="/admin"
              className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-brand ring-1 ring-amber-800/15 transition-colors hover:bg-amber-100"
            >
              Admin
            </Link>
          )}
          {user ? (
            <form action={signOut}>
              <button
                aria-label="Log out"
                className="flex items-center gap-1 rounded-lg p-1.5 text-stone-600 transition-colors hover:bg-stone-100 hover:text-stone-900"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </form>
          ) : (
            <Link
              href="/login"
              className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-stone-700 transition-colors hover:bg-stone-100 hover:text-stone-900"
            >
              <User className="h-4 w-4" />
              <span>Log in</span>
            </Link>
          )}
          <ThemeToggle />
          <CartLink />
        </nav>
      </div>
    </header>
  );
}