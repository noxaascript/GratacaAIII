import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { decryptFromBase64 } from "@/lib/crypto";
import { generateAssistantReply, type Provider } from "@/lib/llm/chat";

export async function POST(req: Request) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = (await req.json().catch(() => null)) as
    | {
        sessionId?: string | null;
        message?: string;
        provider?: Provider;
        model?: string;
      }
    | null;

  const message = body?.message?.trim();
  const provider = body?.provider;
  const model = body?.model?.trim();
  if (!message || !provider || !model) {
    return NextResponse.json(
      { error: "Missing message/provider/model" },
      { status: 400 },
    );
  }

  const admin = createSupabaseAdminClient();
  let sessionId = body?.sessionId ?? null;

  if (sessionId) {
    const { data: session, error } = await admin
      .from("chat_sessions")
      .select("id")
      .eq("id", sessionId)
      .eq("user_id", user.id)
      .maybeSingle();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    if (!session)
      return NextResponse.json({ error: "Session not found" }, { status: 404 });
  } else {
    const title = message.slice(0, 60);
    const { data: created, error } = await admin
      .from("chat_sessions")
      .insert({ user_id: user.id, title })
      .select("id")
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    sessionId = created.id;
  }

  // Save user message
  {
    const { error } = await admin.from("chat_messages").insert({
      user_id: user.id,
      session_id: sessionId,
      role: "user",
      content: message,
    });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // Load recent messages for context
  const { data: prior, error: priorError } = await admin
    .from("chat_messages")
    .select("role,content,created_at")
    .eq("user_id", user.id)
    .eq("session_id", sessionId)
    .order("created_at", { ascending: true })
    .limit(24);

  if (priorError)
    return NextResponse.json({ error: priorError.message }, { status: 500 });

  // Get provider key
  const { data: keyRow, error: keyError } = await admin
    .from("api_keys")
    .select("encrypted_key")
    .eq("user_id", user.id)
    .eq("provider", provider)
    .maybeSingle();

  if (keyError)
    return NextResponse.json({ error: keyError.message }, { status: 500 });

  if (!keyRow?.encrypted_key) {
    return NextResponse.json(
      {
        error: `No API key saved for provider "${provider}". Go to Account → Provider API keys.`,
      },
      { status: 400 },
    );
  }

  const apiKey = decryptFromBase64(keyRow.encrypted_key);

  const system =
    "You are SOLO Studio: an extremely smart, 'thick-brain' AI designer/coder. " +
    "Use a minimalist black/white aesthetic. " +
    "When the user asks for website/app code, respond with clear steps and code snippets. " +
    "Prefer practical Next.js + Tailwind patterns. Keep answers concise but correct.";

  const messages = [
    { role: "system" as const, content: system },
    ...(prior ?? []).map((m) => ({
      role: m.role as "user" | "assistant" | "system",
      content: m.content as string,
    })),
  ];

  // Ask model
  let assistantText = "";
  try {
    assistantText = await generateAssistantReply({
      provider,
      model,
      apiKey,
      messages,
    });
  } catch (e) {
    return NextResponse.json(
      {
        error:
          e instanceof Error ? e.message : "Failed to generate assistant reply",
      },
      { status: 500 },
    );
  }

  // Save assistant message
  {
    const { error } = await admin.from("chat_messages").insert({
      user_id: user.id,
      session_id: sessionId,
      role: "assistant",
      content: assistantText,
    });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    sessionId,
    assistant: { content: assistantText },
  });
}

