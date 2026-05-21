"use client";

import { useEffect, useState, useTransition } from "react";

type Provider =
  | "openai"
  | "anthropic"
  | "google"
  | "deepseek"
  | "openrouter"
  | "xai"
  | "mistral";

type ApiKeyRow = {
  provider: Provider;
  masked: string;
  created_at: string;
};

const PROVIDERS: Array<{
  id: Provider;
  label: string;
  help: string;
}> = [
  { id: "openai", label: "OpenAI", help: "Used for GPT models." },
  { id: "anthropic", label: "Anthropic", help: "Used for Claude models." },
  { id: "google", label: "Google", help: "Used for Gemini models." },
  { id: "deepseek", label: "DeepSeek", help: "OpenAI-compatible endpoint." },
  {
    id: "openrouter",
    label: "OpenRouter",
    help: "Great for Meta/Llama models (and many others).",
  },
  { id: "xai", label: "xAI", help: "OpenAI-compatible endpoint (Grok)." },
  { id: "mistral", label: "Mistral", help: "OpenAI-compatible endpoint." },
];

export function AccountShell() {
  const [keys, setKeys] = useState<Record<string, ApiKeyRow>>({});
  const [provider, setProvider] = useState<Provider>("openai");
  const [apiKey, setApiKey] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    refresh();
  }, []);

  async function refresh() {
    const res = await fetch("/api/account/keys", { cache: "no-store" });
    if (!res.ok) return;
    const data = (await res.json()) as { keys: ApiKeyRow[] };
    const map: Record<string, ApiKeyRow> = {};
    data.keys.forEach((k) => (map[k.provider] = k));
    setKeys(map);
  }

  async function save() {
    setStatus(null);
    startTransition(async () => {
      const res = await fetch("/api/account/keys", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ provider, apiKey }),
      });
      const data = (await res.json()) as { ok?: true; error?: string };
      if (!res.ok) {
        setStatus(data.error ?? "Failed to save key.");
        return;
      }
      setApiKey("");
      setStatus("Saved.");
      await refresh();
    });
  }

  async function remove(p: Provider) {
    setStatus(null);
    startTransition(async () => {
      const res = await fetch("/api/account/keys", {
        method: "DELETE",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ provider: p }),
      });
      const data = (await res.json()) as { ok?: true; error?: string };
      if (!res.ok) {
        setStatus(data.error ?? "Failed to remove key.");
        return;
      }
      setStatus("Removed.");
      await refresh();
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <section className="rounded-2xl border border-black/10 p-6">
        <h2 className="text-sm font-medium">Provider API keys</h2>
        <p className="pt-1 text-sm text-black/60">
          Keys are encrypted at rest (server-side secret required).
        </p>

        <div className="grid gap-3 pt-4 md:grid-cols-[180px_1fr_120px]">
          <select
            value={provider}
            onChange={(e) => setProvider(e.target.value as Provider)}
            className="rounded-md border border-black/15 bg-white px-3 py-2 text-sm"
          >
            {PROVIDERS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>

          <input
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            className="rounded-md border border-black/15 bg-white px-3 py-2 text-sm outline-none focus:border-black"
            placeholder="Paste API key"
          />

          <button
            type="button"
            disabled={pending || !apiKey.trim()}
            onClick={save}
            className="rounded-md bg-black px-4 py-2 text-sm text-white hover:bg-black/85 disabled:opacity-50"
          >
            {pending ? "Saving…" : "Save"}
          </button>
        </div>

        <div className="pt-3 text-xs text-black/60">
          {PROVIDERS.find((p) => p.id === provider)?.help}
        </div>

        {status ? (
          <div className="mt-4 rounded-md border border-black/10 p-3 text-sm text-black/80">
            {status}
          </div>
        ) : null}
      </section>

      <section className="rounded-2xl border border-black/10 p-6">
        <h2 className="text-sm font-medium">Saved keys</h2>
        <div className="pt-3 grid gap-2">
          {PROVIDERS.map((p) => {
            const row = keys[p.id];
            return (
              <div
                key={p.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-black/10 px-4 py-3"
              >
                <div className="min-w-0">
                  <div className="text-sm font-medium">{p.label}</div>
                  <div className="font-mono text-xs text-black/60">
                    {row ? row.masked : "—"}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {row ? (
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => remove(p.id)}
                      className="rounded-md border border-black/15 px-3 py-1.5 text-xs hover:bg-black hover:text-white disabled:opacity-50"
                    >
                      Remove
                    </button>
                  ) : (
                    <span className="text-xs text-black/40">Not set</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
        <div className="pt-3 text-xs text-black/60">
          Meta/Llama models: use <span className="font-medium">OpenRouter</span>{" "}
          and set model to e.g.{" "}
          <span className="font-mono">meta-llama/llama-3.1-70b-instruct</span>.
        </div>
      </section>
    </div>
  );
}

