import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { encryptToBase64, maskKey } from "@/lib/crypto";

export async function GET() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from("api_keys")
    .select("provider, masked, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (error)
    return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ keys: data ?? [] });
}

export async function POST(req: Request) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = (await req.json().catch(() => null)) as
    | { provider?: string; apiKey?: string }
    | null;
  const provider = body?.provider?.trim();
  const apiKey = body?.apiKey?.trim();
  if (!provider || !apiKey)
    return NextResponse.json({ error: "Missing provider/apiKey" }, { status: 400 });

  const encrypted_key = encryptToBase64(apiKey);
  const masked = maskKey(apiKey);

  const admin = createSupabaseAdminClient();
  const { error } = await admin
    .from("api_keys")
    .upsert(
      { user_id: user.id, provider, encrypted_key, masked },
      { onConflict: "user_id,provider" },
    );

  if (error)
    return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = (await req.json().catch(() => null)) as
    | { provider?: string }
    | null;
  const provider = body?.provider?.trim();
  if (!provider)
    return NextResponse.json({ error: "Missing provider" }, { status: 400 });

  const admin = createSupabaseAdminClient();
  const { error } = await admin
    .from("api_keys")
    .delete()
    .eq("user_id", user.id)
    .eq("provider", provider);

  if (error)
    return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ ok: true });
}

