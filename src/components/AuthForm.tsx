"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type AccountRole = "buyer" | "seller";

function getSafeNext(rawNext: string | null): string {
  if (!rawNext) return "/";
  if (!rawNext.startsWith("/") || rawNext.startsWith("//")) return "/";
  return rawNext;
}

export default function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawNext = searchParams.get("next");
  const next = getSafeNext(rawNext);

  const [role, setRole] = useState<AccountRole>("buyer");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const authSuffix = next !== "/" ? `?next=${encodeURIComponent(next)}` : "";

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setErr("");

    const f = new FormData(e.currentTarget);
    const sb = createClient();
    const email = String(f.get("email") || "").trim();
    const password = String(f.get("password") || "");
    const fullName = String(f.get("full_name") || "").trim();

    const { data, error } =
      mode === "login"
        ? await sb.auth.signInWithPassword({ email, password })
        : await sb.auth.signUp({
            email,
            password,
            options: {
              data: {
                full_name: fullName,
                role,
              },
            },
          });

    if (error) {
      setErr(error.message);
      setBusy(false);
      return;
    }

    const userId = data.user?.id;
    if (userId) {
      // Sign up ከሆነ የተመረጠውን role (buyer ወይም seller) በ profiles ውስጥ እናስቀምጣለን
      if (mode === "signup") {
        const { data: existing } = await sb
          .from("profiles")
          .select("role")
          .eq("id", userId)
          .maybeSingle();

        if (existing?.role !== "admin") {
          await sb
            .from("profiles")
            .upsert({ id: userId, full_name: fullName, role }, { onConflict: "id" });
        }
      }

      // የገባው ተጠቃሚ role ምን እንደሆነ ፈትሾ ወደ ተገቢው ገጽ እንልካለን
      const { data: profile } = await sb
        .from("profiles")
        .select("role")
        .eq("id", userId)
        .maybeSingle();

      if (!rawNext) {
        if (profile?.role === "admin") {
          router.push("/admin");
          router.refresh();
          return;
        }
        if (profile?.role === "seller" || (mode === "signup" && role === "seller")) {
          router.push("/seller");
          router.refresh();
          return;
        }
      }
    }

    router.push(next);
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="mx-auto max-w-sm space-y-4 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
      <h1 className="text-2xl font-bold text-stone-900">
        {mode === "login" ? "Log in" : "Create account"}
      </h1>

      {mode === "signup" && (
        <>
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold uppercase tracking-wide text-stone-600">
              Account type
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setRole("buyer")}
                className={`rounded-xl border px-3 py-2.5 text-left transition ${
                  role === "buyer"
                    ? "border-emerald-800 bg-emerald-50 text-emerald-950 ring-1 ring-emerald-800"
                    : "border-stone-200 bg-white text-stone-700 hover:bg-stone-50"
                }`}
              >
                <div className="text-sm font-bold">Buyer</div>
                <div className="text-[11px] text-stone-500">Shop & order goods</div>
              </button>

              <button
                type="button"
                onClick={() => setRole("seller")}
                className={`rounded-xl border px-3 py-2.5 text-left transition ${
                  role === "seller"
                    ? "border-amber-600 bg-amber-50 text-amber-950 ring-1 ring-amber-600"
                    : "border-stone-200 bg-white text-stone-700 hover:bg-stone-50"
                }`}
              >
                <div className="text-sm font-bold">Seller</div>
                <div className="text-[11px] text-stone-500">List & supply products</div>
              </button>
            </div>
          </div>

          <input
            name="full_name"
            required
            placeholder="Full name"
            className="input"
          />
        </>
      )}

      <input
        name="email"
        type="email"
        required
        placeholder="Email"
        className="input"
      />

      <input
        name="password"
        type="password"
        required
        minLength={6}
        placeholder="Password (6+ characters)"
        className="input"
      />

      {err && (
        <p role="alert" className="text-sm text-red-600">
          {err}
        </p>
      )}

      <button disabled={busy} className="btn w-full">
        {busy ? "Please wait..." : mode === "login" ? "Log in" : "Sign up"}
      </button>

      <p className="text-sm text-stone-600">
        {mode === "login" ? (
          <>
            New here?{" "}
            <Link href={`/signup${authSuffix}`} className="text-brand underline">
              Create an account
            </Link>
          </>
        ) : (
          <>
            Have an account?{" "}
            <Link href={`/login${authSuffix}`} className="text-brand underline">
              Log in
            </Link>
          </>
        )}
      </p>
    </form>
  );
}