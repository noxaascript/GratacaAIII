import Link from "next/link";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default function Home() {
  // Server component: can read auth state.
  // eslint-disable-next-line @typescript-eslint/no-floating-promises
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-10 px-4 py-12">
      <Hero />
      <Features />
      <CTA />
    </div>
  );
}

async function Hero() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <section className="rounded-2xl border border-black/10 p-8">
      <div className="flex flex-col gap-4">
        <p className="font-mono text-xs text-black/60">
          Minimal • Black/White • “Thicker brain” mode
        </p>
        <h1 className="text-3xl font-semibold tracking-tight">
          AI Designer + Coder Studio
        </h1>
        <p className="max-w-2xl text-black/70">
          Chat with multiple model providers, keep separate sessions, store your
          API keys securely, and generate web code you can deploy instantly.
        </p>
        <div className="flex flex-wrap gap-3 pt-2">
          <Link
            className="rounded-md bg-black px-4 py-2 text-white hover:bg-black/85"
            href={user ? "/chat" : "/auth/login"}
          >
            {user ? "Go to Chat" : "Sign in to start"}
          </Link>
          <Link
            className="rounded-md border border-black/15 px-4 py-2 hover:bg-black hover:text-white"
            href="/account"
          >
            Account
          </Link>
        </div>
      </div>
    </section>
  );
}

function Features() {
  const items = [
    ["Multi-session chat", "Separate threads per project."],
    ["Multi-provider models", "OpenAI, Claude, Gemini, DeepSeek + (extensible)."],
    ["API keys", "Bring-your-own-key; stored per user."],
    ["Minimal UI", "Fast, black/white, distraction-free."],
  ];

  return (
    <section className="grid gap-4 md:grid-cols-2">
      {items.map(([title, desc]) => (
        <div key={title} className="rounded-2xl border border-black/10 p-6">
          <div className="font-medium">{title}</div>
          <div className="pt-1 text-sm text-black/70">{desc}</div>
        </div>
      ))}
    </section>
  );
}

function CTA() {
  return (
    <section className="rounded-2xl border border-black/10 p-8">
      <div className="flex flex-col gap-3">
        <div className="font-medium">Shared design (ChatGPT-style)</div>
        <div className="text-sm text-black/70">
          Same minimalist design language across the app + website, consistent
          components, and a single “studio” experience.
        </div>
      </div>
    </section>
  );
}
