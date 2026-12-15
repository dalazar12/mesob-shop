"use client";

import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Msg = { id: string; sender_id: string; body: string; created_at: string };
const time = (d: string) => new Intl.DateTimeFormat("en-GB", { timeStyle: "short", dateStyle: "short", timeZone: "Africa/Addis_Ababa" }).format(new Date(d));

export default function ChatRoom({ conversationId, userId, initial }: { conversationId: string; userId: string; initial: Msg[] }) {
  const [messages, setMessages] = useState<Msg[]>(initial);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const end = useRef<HTMLDivElement>(null);
  const sb = useRef(createClient()).current;

  const addOnce = (m: Msg) => setMessages((p) => (p.some((x) => x.id === m.id) ? p : [...p, m]));

  useEffect(() => {
    const channel = sb.channel(`chat-${conversationId}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: `conversation_id=eq.${conversationId}` }, (e) => addOnce(e.new as Msg))
      .subscribe();
    return () => { sb.removeChannel(channel); };
  }, [conversationId, sb]);

  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const body = text.trim();
    if (!body) return;
    setText("");
    setError("");
    const { data, error } = await sb.from("messages").insert({ conversation_id: conversationId, body }).select("id,sender_id,body,created_at").single();
    if (error) { setError("Message not sent. Try again."); setText(body); }
    else addOnce(data);
  }

  return (
    <div className="flex h-[70vh] flex-col rounded-3xl border border-stone-200 bg-white shadow-lg">
      <div className="flex-1 space-y-2 overflow-y-auto p-4" aria-live="polite">
        {messages.length === 0 && <p className="text-center text-stone-500">Say hello and ask about the product.</p>}
        {messages.map((m) => (
          <div key={m.id} className={`max-w-[80%] animate-[pop_.3s_both] rounded-2xl px-3 py-2 text-sm ${m.sender_id === userId ? "ml-auto bg-brand text-white" : "bg-stone-100 text-stone-900"}`}>
            <p className="whitespace-pre-wrap break-words">{m.body}</p>
            <p className="mt-1 text-[10px] opacity-70">{time(m.created_at)}</p>
          </div>
        ))}
        <div ref={end} />
      </div>
      {error && <p role="alert" className="px-4 text-sm text-red-600">{error}</p>}
      <form onSubmit={send} className="flex gap-2 border-t border-stone-200 p-3">
        <input value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} placeholder="Type a message" className="input" />
        <button className="btn">Send</button>
      </form>
    </div>
  );
}
