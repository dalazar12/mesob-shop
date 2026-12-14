import "./globals.css";
import type { Metadata } from "next";
import { CartProvider } from "@/lib/cart";
import Header from "@/components/Header";
import ChatBot from "@/components/ChatBot";

export const metadata: Metadata = {
  title: "Mesob Shop | Addis Ababa Marketplace",
  description: "Shop online in Ethiopia. Pay with Telebirr, CBE Birr and cards.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: `try{var t=localStorage.getItem("theme");if(t==="dark"||(!t&&matchMedia("(prefers-color-scheme: dark)").matches))document.documentElement.classList.add("dark")}catch(e){}` }} />
      </head>
      <body className="min-h-screen bg-stone-50 text-stone-900 antialiased selection:bg-amber-200 selection:text-stone-950">
        <CartProvider>
          <Header />
          <main className="mx-auto min-h-[70vh] max-w-6xl px-4 py-8 sm:px-6">{children}</main>
          <footer className="border-t border-stone-200/80 bg-white py-8 text-center text-sm text-stone-500">
            <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 sm:flex-row">
              <p className="font-medium text-stone-700">Mesob Shop</p>
              <a href="/contact" className="underline">Contact / Report a problem</a>
              <p>© 2026 Mesob Shop · Addis Ababa, Ethiopia</p>
            </div>
          </footer>
          <ChatBot />
        </CartProvider>
      </body>
    </html>
  );
}