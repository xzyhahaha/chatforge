import { AppNav } from "@/components/layout/AppNav";
import { ChatWorkspace } from "@/components/chat/ChatWorkspace";

export default function ChatPage() {
  return (
    <div className="h-[100dvh] w-full overflow-hidden bg-zinc-100 dark:bg-zinc-950">
      <AppNav />
      <ChatWorkspace />
    </div>
  );
}
