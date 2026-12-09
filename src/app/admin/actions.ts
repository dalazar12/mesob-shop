"use server";
import { revalidatePath } from "next/cache";
import { requireAdmin, createClient } from "@/lib/supabase/server";

async function guard() {
  if (!(await requireAdmin())) throw new Error("Not allowed");
  return createClient(); // RLS admin policies apply
}
const fields = (f: FormData) => ({
  name: String(f.get("name")), description: String(f.get("description") ?? ""),
  price: Number(f.get("price")), stock: Number(f.get("stock")),
  image_url: String(f.get("image_url") ?? "") || null, category_id: String(f.get("category_id") ?? "") || null,
  featured: f.get("featured") === "on",
});
export async function addProduct(f: FormData) { const sb = await guard(); await sb.from("products").insert(fields(f)); revalidatePath("/admin"); }
export async function updateProduct(f: FormData) { const sb = await guard(); await sb.from("products").update(fields(f)).eq("id", String(f.get("id"))); revalidatePath("/admin"); }
export async function deleteProduct(f: FormData) { const sb = await guard(); await sb.from("products").delete().eq("id", String(f.get("id"))); revalidatePath("/admin"); }
export async function setOrderStatus(f: FormData) { const sb = await guard(); await sb.from("orders").update({ status: String(f.get("status")) }).eq("id", String(f.get("id"))); revalidatePath("/admin"); }
