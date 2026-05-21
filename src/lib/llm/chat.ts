export type ChatRole = "system" | "user" | "assistant";

export type Provider =
  | "openai"
  | "anthropic"
  | "google"
  | "deepseek"
  | "openrouter"
  | "xai"
  | "mistral";

export type ChatMessage = { role: ChatRole; content: string };

export async function generateAssistantReply(opts: {
  provider: Provider;
  model: string;
  apiKey: string;
  messages: ChatMessage[];
}) {
  const { provider, model, apiKey, messages } = opts;

  switch (provider) {
    case "anthropic":
      return anthropicReply({ apiKey, model, messages });
    case "google":
      return googleReply({ apiKey, model, messages });
    case "openai":
    case "deepseek":
    case "openrouter":
    case "xai":
    case "mistral":
      return openAICompatReply({
        apiKey,
        model,
        messages,
        baseUrl: getOpenAICompatBaseUrl(provider),
        extraHeaders:
          provider === "openrouter"
            ? {
                // Optional but nice to set for OpenRouter analytics.
                "HTTP-Referer": "http://localhost",
                "X-Title": "SOLO Studio",
              }
            : undefined,
      });
    default: {
      const _exhaustive: never = provider;
      return _exhaustive;
    }
  }
}

function getOpenAICompatBaseUrl(provider: Provider) {
  switch (provider) {
    case "openai":
      return "https://api.openai.com/v1";
    case "deepseek":
      return "https://api.deepseek.com";
    case "openrouter":
      return "https://openrouter.ai/api/v1";
    case "xai":
      return "https://api.x.ai/v1";
    case "mistral":
      return "https://api.mistral.ai/v1";
    default:
      throw new Error(`Unsupported provider for OpenAI-compat: ${provider}`);
  }
}

async function openAICompatReply(opts: {
  apiKey: string;
  model: string;
  messages: ChatMessage[];
  baseUrl: string;
  extraHeaders?: Record<string, string>;
}) {
  const res = await fetch(`${opts.baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${opts.apiKey}`,
      ...(opts.extraHeaders ?? {}),
    },
    body: JSON.stringify({
      model: opts.model,
      messages: opts.messages,
      temperature: 0.2,
    }),
  });

  const data = (await res.json().catch(() => null)) as any;
  if (!res.ok) {
    throw new Error(data?.error?.message ?? "Model request failed");
  }
  const content = data?.choices?.[0]?.message?.content;
  if (!content) throw new Error("Empty response from model");
  return String(content);
}

async function anthropicReply(opts: {
  apiKey: string;
  model: string;
  messages: ChatMessage[];
}) {
  const system = opts.messages.find((m) => m.role === "system")?.content;
  const msgs = opts.messages
    .filter((m) => m.role !== "system")
    .map((m) => ({ role: m.role, content: m.content }));

  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": opts.apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: opts.model,
      system,
      max_tokens: 1024,
      messages: msgs,
    }),
  });

  const data = (await res.json().catch(() => null)) as any;
  if (!res.ok) {
    throw new Error(data?.error?.message ?? "Anthropic request failed");
  }

  const text = data?.content?.find?.((c: any) => c.type === "text")?.text;
  if (!text) throw new Error("Empty response from Claude");
  return String(text);
}

async function googleReply(opts: {
  apiKey: string;
  model: string;
  messages: ChatMessage[];
}) {
  // Gemini uses a different format; we convert to a simple chat.
  const contents = opts.messages
    .filter((m) => m.role !== "system")
    .map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }],
    }));

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    opts.model,
  )}:generateContent?key=${encodeURIComponent(opts.apiKey)}`;

  const res = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      contents,
      generationConfig: { temperature: 0.2, maxOutputTokens: 1024 },
    }),
  });

  const data = (await res.json().catch(() => null)) as any;
  if (!res.ok) {
    throw new Error(data?.error?.message ?? "Gemini request failed");
  }

  const text =
    data?.candidates?.[0]?.content?.parts?.map?.((p: any) => p.text).join("") ??
    "";
  if (!text) throw new Error("Empty response from Gemini");
  return String(text);
}

