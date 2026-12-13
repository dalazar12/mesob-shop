"use client";

import { useState } from "react";
import { MessageCircle, Send, X } from "lucide-react";

type Msg = { role: "user" | "model"; text: string };
const IDEAS = ["What coffee do you have?", "ዋጋው ስንት ነው?", "How do I pay?"];

export default function ChatBot() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);

  async function ask(question: string) {
    if (!question.trim() || busy) return;
    const next: Msg[] = [...messages, { role: "user", text: question.trim() }];
    setMessages(next);
    setText("");
    setBusy(true);
    let answer = "Could not connect. Please try again.";
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next }),
      });
      const json = await res.json();
      answer = json.reply ?? json.error ?? answer;
    } catch {}
    setMessages([...next, { role: "model", text: answer }]);
    setBusy(false);
  }

  return (
    <div className="fixed bottom-4 right-4 z-40">
      {open && (
        <div className="mb-3 flex h-[26rem] max-h-[70vh] w-[min(22rem,calc(100vw-2rem))] flex-col rounded-2xl border border-stone-200 bg-white shadow-2xl">
          <p className="rounded-t-2xl bg-brand px-4 py-3 font-semibold text-white">Ask Mesob</p>
          <div className="flex-1 space-y-2 overflow-y-auto p-3 text-sm" aria-live="polite">
            {messages.length === 0 && IDEAS.map((q) => (
              <button key={q} onClick={() => ask(q)} className="btn-alt w-full !text-sm">{q}</button>
            ))}
            {messages.map((m, i) => (
              <p key={i} className={`w-fit max-w-[85%] whitespace-pre-wrap rounded-2xl px-3 py-2 ${m.role === "user" ? "ml-auto bg-brand text-white" : "bg-stone-100"}`}>{m.text}</p>
            ))}
            {busy && <p className="animate-pulse text-stone-500">Typing…</p>}
          </div>
          <form onSubmit={(e) => { e.preventDefault(); ask(text); }} className="flex gap-2 border-t border-stone-200 p-2">
            <input value={text} onChange={(e) => setText(e.target.value)} maxLength={500} placeholder="Ask about a product" className="input" />
            <button aria-label="Send" className="btn !px-3"><Send className="h-4 w-4" /></button>
          </form>
        </div>
      )}
      <button onClick={() => setOpen(!open)} aria-label={open ? "Close chat" : "Open chat"} className="btn ml-auto flex h-14 w-14 !p-0 shadow-xl">
        {open ? <X /> : <MessageCircle />}
      </button>
    </div>
  );
}
