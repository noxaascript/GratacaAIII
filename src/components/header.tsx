import Link from "next/link";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { SignOutButton } from "./sign-out-button";

export async function Header() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <header className="sticky top-0 z-50 border-b border-black/10 bg-white/80 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <div className="flex items-center gap-6">
          <Link href="/" className="font-mono text-sm tracking-tight">
            SOLO<span className="text-black/50">.studio</span>
          </Link>
          <nav className="hidden items-center gap-4 text-sm md:flex">
            <Link className="text-black/70 hover:text-black" href="/">
              Home
            </Link>
            <Link className="text-black/70 hover:text-black" href="/chat">
              Chat
            </Link>
            <Link className="text-black/70 hover:text-black" href="/account">
              Account
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-3 text-sm">
          {user ? (
            <>
              <span className="hidden text-black/60 md:inline">
                {user.email ?? "Signed in"}
              </span>
              <SignOutButton />
            </>
          ) : (
            <Link
              href="/auth/login"
              className="rounded-md border border-black/15 px-3 py-1.5 hover:bg-black hover:text-white"
            >
              Sign in
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}

