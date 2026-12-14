import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

async function report(formData: FormData) {
  "use server";
  const sb = await createClient();
  const { error } = await sb.from("reports").insert({
    contact: String(formData.get("contact") ?? "").trim(),
    message: String(formData.get("message") ?? "").trim(),
  });
  redirect(error ? "/contact?failed=1" : "/contact?sent=1");
}

export default async function Contact({ searchParams }: { searchParams: Promise<{ sent?: string; failed?: string }> }) {
  const { sent, failed } = await searchParams;
  return (
    <form action={report} className="mx-auto max-w-md space-y-3">
      <h1 className="text-2xl font-bold">Contact us or report a problem</h1>
      {sent && <p role="status" className="text-brand">Sent. We will get back to you.</p>}
      {failed && <p role="alert">Not sent. Write at least 5 characters and try again.</p>}
      <input name="contact" required minLength={3} maxLength={100} placeholder="Your phone or email" className="input" />
      <textarea name="message" required minLength={5} maxLength={2000} rows={5} placeholder="What happened? Add your order number if you have one." className="input" />
      <button className="btn">Send report</button>
    </form>
  );
}
