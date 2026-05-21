"use client";

import { useTransition } from "react";
import { signOut } from "@/lib/supabase/actions";

export function SignOutButton() {
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => startTransition(() => signOut())}
      className="rounded-md border border-black/15 px-3 py-1.5 hover:bg-black hover:text-white disabled:opacity-50"
    >
      {pending ? "Signing out…" : "Sign out"}
    </button>
  );
}

