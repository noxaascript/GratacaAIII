import { AccountShell } from "./ui/account-shell";

export default function AccountPage() {
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-12">
      <h1 className="text-2xl font-semibold tracking-tight">Account</h1>
      <AccountShell />
    </div>
  );
}

