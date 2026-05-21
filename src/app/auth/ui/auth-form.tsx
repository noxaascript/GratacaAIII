"use client";

import { useMemo, useState, useTransition } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export function AuthForm() {
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function submit() {
    setError(null);
    setMessage(null);

    startTransition(async () => {
      const fn =
        mode === "signin"
          ? supabase.auth.signInWithPassword
          : supabase.auth.signUp;

      const { error } = await fn({ email, password });
      if (error) {
        setError(error.message);
        return;
      }

      setMessage(
        mode === "signup"
          ? "Account created. Check your email if confirmation is enabled."
          : "Signed in. Redirecting…",
      );

      // Hard refresh so server components see the cookie session.
      window.location.href = "/chat";
    });
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setMode("signin")}
          className={[
            "rounded-md border px-3 py-1.5 text-sm",
            mode === "signin"
              ? "border-black bg-black text-white"
              : "border-black/15 hover:bg-black hover:text-white",
          ].join(" ")}
        >
          Sign in
        </button>
        <button
          type="button"
          onClick={() => setMode("signup")}
          className={[
            "rounded-md border px-3 py-1.5 text-sm",
            mode === "signup"
              ? "border-black bg-black text-white"
              : "border-black/15 hover:bg-black hover:text-white",
          ].join(" ")}
        >
          Sign up
        </button>
      </div>

      <label className="flex flex-col gap-1">
        <span className="text-xs text-black/60">Email</span>
        <input
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          type="email"
          className="rounded-md border border-black/15 bg-white px-3 py-2 outline-none focus:border-black"
          placeholder="you@example.com"
        />
      </label>

      <label className="flex flex-col gap-1">
        <span className="text-xs text-black/60">Password</span>
        <input
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          type="password"
          className="rounded-md border border-black/15 bg-white px-3 py-2 outline-none focus:border-black"
          placeholder="••••••••"
        />
      </label>

      <button
        type="button"
        disabled={pending || !email || !password}
        onClick={submit}
        className="mt-2 rounded-md bg-black px-4 py-2 text-white hover:bg-black/85 disabled:opacity-50"
      >
        {pending ? "Working…" : mode === "signin" ? "Sign in" : "Create account"}
      </button>

      {error ? (
        <div className="rounded-md border border-black/15 p-3 text-sm text-black">
          <div className="font-medium">Error</div>
          <div className="pt-1 text-black/70">{error}</div>
        </div>
      ) : null}

      {message ? (
        <div className="rounded-md border border-black/15 p-3 text-sm text-black/80">
          {message}
        </div>
      ) : null}
    </div>
  );
}

