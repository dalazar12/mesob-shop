"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

async function getSellerContext() {
  const sb = await createClient();
  const { data: { user }, error: authError } = await sb.auth.getUser();
  if (authError || !user) redirect("/login?next=/seller");

  const { data: profile, error: profileError } = await sb
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();
  if (profileError) throw new Error(`Could not verify account role: ${profileError.message}`);
  if (profile.role !== "seller" && profile.role !== "admin") {
    throw new Error("Only sellers and admins can manage products.");
  }

  return { sb, user, isAdmin: profile.role === "admin" };
}

function productFields(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  const rawPrice = formData.get("price");
  const rawStock = formData.get("stock");
  const price = typeof rawPrice === "string" && rawPrice.trim() ? Number(rawPrice) : NaN;
  const stock = typeof rawStock === "string" && rawStock.trim() ? Number(rawStock) : NaN;
  if (!name || !Number.isFinite(price) || price < 0 || !Number.isInteger(stock) || stock < 0) {
    throw new Error("Enter a product name, a valid non-negative price, and a whole-number stock quantity.");
  }

  return {
    name,
    description: String(formData.get("description") ?? "").trim() || null,
    price,
    stock,
    image_url: String(formData.get("image_url") ?? "").trim() || null,
  };
}

async function categoryId(sb: Awaited<ReturnType<typeof createClient>>, formData: FormData): Promise<string | null> {
  const name = String(formData.get("category") ?? "").trim();
  if (!name) return null;
  const { data, error } = await sb.rpc("get_or_create_category", { category_name: name });
  if (error) throw new Error(`Could not save category: ${error.message}`);
  return data;
}

async function photo(sb: Awaited<ReturnType<typeof createClient>>, userId: string, formData: FormData) {
  const file = formData.get("photo");
  if (!(file instanceof File) || !file.size) return {};
  const path = `${userId}/${crypto.randomUUID()}`;
  const { error } = await sb.storage.from("product-images").upload(path, file, { contentType: file.type });
  if (error) throw new Error(`Could not upload photo: ${error.message}`);
  return { image_url: sb.storage.from("product-images").getPublicUrl(path).data.publicUrl };
}

function revalidateSellerPages() {
  for (const path of ["/seller", "/products", "/", "/admin"]) revalidatePath(path);
}

export async function becomeSeller() {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) redirect("/login?next=/seller");
  const { error } = await sb.rpc("become_seller");
  if (error) throw new Error(`Could not start selling: ${error.message}`);
  revalidatePath("/seller");
}

export async function addSellerProduct(formData: FormData) {
  const { sb, user } = await getSellerContext();
  const { error } = await sb.from("products").insert({
    ...productFields(formData),
    category_id: await categoryId(sb, formData),
    ...(await photo(sb, user.id, formData)),
    seller_id: user.id,
  });
  if (error) throw new Error(`Could not add product: ${error.message}`);
  revalidateSellerPages();
}

export async function updateSellerProduct(formData: FormData) {
  const { sb, user, isAdmin } = await getSellerContext();
  const id = String(formData.get("id") ?? "").trim();
  if (!id) throw new Error("Product ID is required.");

  let query = sb.from("products").update({ ...productFields(formData), category_id: await categoryId(sb, formData), ...(await photo(sb, user.id, formData)) }).eq("id", id);
  if (!isAdmin) query = query.eq("seller_id", user.id);
  const { data, error } = await query.select("id");
  if (error) throw new Error(`Could not update product: ${error.message}`);
  if (!data?.length) throw new Error("Product not found or you do not have permission to update it.");
  revalidateSellerPages();
}

export async function deleteSellerProduct(formData: FormData) {
  const { sb, user, isAdmin } = await getSellerContext();
  const id = String(formData.get("id") ?? "").trim();
  if (!id) throw new Error("Product ID is required.");

  let query = sb.from("products").delete().eq("id", id);
  if (!isAdmin) query = query.eq("seller_id", user.id);
  const { data, error } = await query.select("id");
  if (error) throw new Error(`Could not delete product: ${error.message}`);
  if (!data?.length) throw new Error("Product not found or you do not have permission to delete it.");
  revalidateSellerPages();
}
