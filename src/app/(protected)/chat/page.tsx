import { ChatShell } from "./ui/chat-shell";

export default function ChatPage() {
  return (
    <div className="mx-auto flex h-[calc(100vh-57px)] max-w-6xl flex-col px-4 py-4">
      <ChatShell />
    </div>
  );
}

