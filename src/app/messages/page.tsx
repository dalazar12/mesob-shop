import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { when } from "@/lib/format";

export default async function Inbox() {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) redirect("/login?next=/messages");
  const { data: chats } = await sb.rpc("my_conversations");

  return (
    <div className="mx-auto max-w-xl space-y-3">
      <h1 className="text-2xl font-bold">Messages</h1>
      {!chats?.length && <p className="text-stone-500">No chats yet. Open a product and tap <b>Chat with seller</b>.</p>}
      {chats?.map((c: { id: string; product_name: string; other_name: string; last_message: string | null; last_at: string }) => (
        <Link key={c.id} href={`/messages/${c.id}`} className="block rounded-2xl border border-stone-200 bg-white p-4 transition hover:-translate-y-0.5 hover:shadow-lg">
          <p className="flex justify-between font-bold"><span>{c.other_name}</span><span className="text-xs font-normal text-stone-500">{when(c.last_at)}</span></p>
          <p className="text-sm text-stone-500">About: {c.product_name}</p>
          <p className="truncate text-sm">{c.last_message ?? "No messages yet"}</p>
        </Link>
      ))}
    </div>
  );
}
