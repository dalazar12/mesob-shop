import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import ChatRoom from "@/components/ChatRoom";

export default async function Chat({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) redirect(`/login?next=/messages/${id}`);
  const { data: chat } = await sb.from("conversations").select("id").eq("id", id).maybeSingle();
  if (!chat) notFound();
  const { data: messages } = await sb.from("messages").select("id,sender_id,body,created_at").eq("conversation_id", id).order("created_at");

  return (
    <div className="mx-auto max-w-xl space-y-3">
      <Link href="/messages" className="text-sm underline">← All messages</Link>
      <ChatRoom conversationId={id} userId={user.id} initial={messages ?? []} />
    </div>
  );
}
