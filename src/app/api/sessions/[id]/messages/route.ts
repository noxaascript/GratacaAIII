import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const admin = createSupabaseAdminClient();

  // Ensure the session belongs to the user.
  const { data: session, error: sessionError } = await admin
    .from("chat_sessions")
    .select("id")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();
  if (sessionError)
    return NextResponse.json({ error: sessionError.message }, { status: 500 });
  if (!session)
    return NextResponse.json({ error: "Not found" }, { status: 404 });

  const { data, error } = await admin
    .from("chat_messages")
    .select("id,role,content,created_at")
    .eq("session_id", id)
    .eq("user_id", user.id)
    .order("created_at", { ascending: true });

  if (error)
    return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ messages: data ?? [] });
}

