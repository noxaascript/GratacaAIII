"use client";

import { useEffect, useMemo, useState } from "react";

type Session = {
  id: string;
  title: string | null;
  created_at: string;
};

type Message = {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  created_at: string;
};

type Provider =
  | "openai"
  | "anthropic"
  | "google"
  | "deepseek"
  | "openrouter"
  | "xai"
  | "mistral";

const PROVIDERS: Array<{ id: Provider; label: string; hint?: string }> = [
  { id: "openai", label: "OpenAI" },
  { id: "anthropic", label: "Claude (Anthropic)" },
  { id: "google", label: "Gemini (Google)" },
  { id: "deepseek", label: "DeepSeek" },
  { id: "openrouter", label: "OpenRouter", hint: "Use for Meta/Llama models" },
  { id: "xai", label: "xAI" },
  { id: "mistral", label: "Mistral" },
];

const DEFAULT_MODELS: Record<Provider, string> = {
  openai: "gpt-4o-mini",
  anthropic: "claude-3-5-sonnet-latest",
  google: "gemini-1.5-pro",
  deepseek: "deepseek-chat",
  openrouter: "meta-llama/llama-3.1-70b-instruct",
  xai: "grok-2-latest",
  mistral: "mistral-large-latest",
};

export function ChatShell() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [prompt, setPrompt] = useState("");
  const [busy, setBusy] = useState(false);

  const [provider, setProvider] = useState<Provider>("openai");
  const [model, setModel] = useState<string>(DEFAULT_MODELS.openai);

  const activeSession = useMemo(
    () => sessions.find((s) => s.id === activeSessionId) ?? null,
    [sessions, activeSessionId],
  );

  useEffect(() => {
    refreshSessions();
  }, []);

  useEffect(() => {
    if (!activeSessionId) {
      setMessages([]);
      return;
    }
    refreshMessages(activeSessionId);
  }, [activeSessionId]);

  useEffect(() => {
    setModel(DEFAULT_MODELS[provider]);
  }, [provider]);

  async function refreshSessions() {
    const res = await fetch("/api/sessions", { cache: "no-store" });
    if (!res.ok) return;
    const data = (await res.json()) as { sessions: Session[] };
    setSessions(data.sessions);
    if (!activeSessionId && data.sessions[0]?.id) setActiveSessionId(data.sessions[0].id);
  }

  async function refreshMessages(sessionId: string) {
    const res = await fetch(`/api/sessions/${sessionId}/messages`, {
      cache: "no-store",
    });
    if (!res.ok) return;
    const data = (await res.json()) as { messages: Message[] };
    setMessages(data.messages);
  }

  async function newChat() {
    setActiveSessionId(null);
    setMessages([]);
    setPrompt("");
  }

  async function send() {
    const text = prompt.trim();
    if (!text || busy) return;
    setPrompt("");
    setBusy(true);

    const optimistic: Message = {
      id: `optimistic-${Date.now()}`,
      role: "user",
      content: text,
      created_at: new Date().toISOString(),
    };
    setMessages((m) => [...m, optimistic]);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          sessionId: activeSessionId,
          message: text,
          provider,
          model,
        }),
      });

      const data = (await res.json()) as
        | {
            sessionId: string;
            assistant: { content: string };
          }
        | { error: string };

      if (!res.ok) throw new Error("error" in data ? data.error : "Request failed");

      const sid = (data as any).sessionId as string;
      if (!activeSessionId) setActiveSessionId(sid);
      await refreshSessions();
      await refreshMessages(sid);
    } catch (e) {
      setMessages((m) => [
        ...m,
        {
          id: `err-${Date.now()}`,
          role: "assistant",
          content:
            e instanceof Error
              ? `Error: ${e.message}`
              : "Error sending message",
          created_at: new Date().toISOString(),
        },
      ]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid h-full min-h-0 grid-cols-1 gap-4 md:grid-cols-[260px_1fr]">
      <aside className="min-h-0 rounded-2xl border border-black/10">
        <div className="flex items-center justify-between border-b border-black/10 p-3">
          <div className="font-mono text-xs text-black/60">Sessions</div>
          <button
            onClick={newChat}
            className="rounded-md border border-black/15 px-2 py-1 text-xs hover:bg-black hover:text-white"
            type="button"
          >
            New
          </button>
        </div>
        <div className="min-h-0 overflow-auto p-2">
          {sessions.length ? (
            <div className="flex flex-col gap-1">
              {sessions.map((s) => {
                const active = s.id === activeSessionId;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setActiveSessionId(s.id)}
                    className={[
                      "w-full rounded-md px-3 py-2 text-left text-sm",
                      active
                        ? "bg-black text-white"
                        : "hover:bg-black/5 text-black",
                    ].join(" ")}
                    title={s.title ?? "Untitled"}
                  >
                    <div className="truncate">
                      {s.title ?? "Untitled session"}
                    </div>
                    <div
                      className={[
                        "pt-0.5 text-xs",
                        active ? "text-white/70" : "text-black/50",
                      ].join(" ")}
                    >
                      {new Date(s.created_at).toLocaleString()}
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="p-3 text-sm text-black/60">
              No sessions yet. Start a new chat.
            </div>
          )}
        </div>
      </aside>

      <section className="flex min-h-0 flex-col rounded-2xl border border-black/10">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/10 p-3">
          <div className="min-w-0">
            <div className="truncate text-sm font-medium">
              {activeSession?.title ?? "New chat"}
            </div>
            <div className="font-mono text-[11px] text-black/50">
              {provider} • {model}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={provider}
              onChange={(e) => setProvider(e.target.value as Provider)}
              className="rounded-md border border-black/15 bg-white px-2 py-1 text-xs"
            >
              {PROVIDERS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>

            <input
              value={model}
              onChange={(e) => setModel(e.target.value)}
              className="w-[240px] rounded-md border border-black/15 bg-white px-2 py-1 text-xs"
              placeholder="Model name"
            />
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-auto p-4">
          {messages.length ? (
            <div className="flex flex-col gap-3">
              {messages.map((m) => (
                <div key={m.id} className="flex flex-col gap-1">
                  <div className="font-mono text-[11px] uppercase tracking-wide text-black/50">
                    {m.role}
                  </div>
                  <div className="whitespace-pre-wrap rounded-xl border border-black/10 p-3 text-sm leading-6">
                    {m.content}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-sm text-black/60">
              Ask for a website, UI, or code. Each session stays separate.
            </div>
          )}
        </div>

        <div className="border-t border-black/10 p-3">
          <div className="flex gap-2">
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={(e) => {
                if ((e.ctrlKey || e.metaKey) && e.key === "Enter") send();
              }}
              className="min-h-[44px] flex-1 resize-none rounded-md border border-black/15 bg-white px-3 py-2 text-sm outline-none focus:border-black"
              placeholder="Write… (Ctrl/⌘ + Enter to send)"
            />
            <button
              type="button"
              disabled={!prompt.trim() || busy}
              onClick={send}
              className="w-[110px] rounded-md bg-black px-4 py-2 text-sm text-white hover:bg-black/85 disabled:opacity-50"
            >
              {busy ? "Thinking…" : "Send"}
            </button>
          </div>
          <div className="pt-2 text-[11px] text-black/50">
            Tip: Store your provider API keys in{" "}
            <a className="underline" href="/account">
              Account
            </a>
            . {PROVIDERS.find((p) => p.id === provider)?.hint ?? ""}
          </div>
        </div>
      </section>
    </div>
  );
}

