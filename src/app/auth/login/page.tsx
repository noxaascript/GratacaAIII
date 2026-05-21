import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { AuthForm } from "../ui/auth-form";

export default async function LoginPage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) redirect("/chat");

  return (
    <div className="mx-auto flex max-w-md flex-col gap-6 px-4 py-12">
      <div className="rounded-2xl border border-black/10 p-6">
        <h1 className="text-xl font-semibold tracking-tight">Sign in</h1>
        <p className="pt-1 text-sm text-black/60">
          Email + password (Supabase).
        </p>
        <div className="pt-6">
          <AuthForm />
        </div>
      </div>
    </div>
  );
}

