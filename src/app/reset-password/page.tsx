"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function ResetPassword() {
  const [message, setMessage] = useState("");

  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const password = String(new FormData(e.currentTarget).get("password"));
    const { error } = await createClient().auth.updateUser({ password });
    setMessage(error ? `${error.message}. Open the newest reset email in this same browser.` : "Password changed. You are logged in.");
  }

  return (
    <form onSubmit={save} className="mx-auto max-w-sm space-y-3">
      <h1 className="text-2xl font-bold">Choose a new password</h1>
      <input name="password" type="password" required minLength={6} placeholder="New password" className="input" />
      <button className="btn w-full">Save password</button>
      {message && <p role="status">{message}</p>}
    </form>
  );
}
