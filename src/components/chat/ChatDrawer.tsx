import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { lazy, Suspense } from "react";
import { Loader2 } from "lucide-react";
import { MessageCenterErrorBoundary } from "@/components/chat/message-center/MessageCenterErrorBoundary";
import { useChat } from "@/context/ChatContext";

const MessageCenterFromContext = lazy(() =>
  import("@/components/chat/message-center/MessageCenter").then((module) => ({
    default: module.MessageCenterFromContext,
  })),
);

export function ChatDrawer() {
  const { activeChat, closeChat } = useChat();
  const open = Boolean(activeChat);
  const peerName = activeChat?.peer.fullName ?? "Messages";

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (!next) closeChat();
      }}
    >
      <SheetContent
        side="right"
        className="flex h-full w-full flex-col gap-0 p-0 !max-w-none sm:!max-w-4xl lg:!max-w-5xl"
      >
        <SheetHeader className="shrink-0 border-b border-border px-6 py-4 pr-12 text-left">
          <SheetTitle>Message center</SheetTitle>
          <SheetDescription>
            {peerName !== "Messages"
              ? `Chatting with ${peerName} · direct & group conversations`
              : "Direct and group conversations · synced in realtime"}
          </SheetDescription>
        </SheetHeader>
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          {open ? (
            <MessageCenterErrorBoundary>
              <Suspense
                fallback={
                  <div className="flex flex-1 items-center justify-center text-sm text-muted-foreground">
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Loading messages…
                  </div>
                }
              >
                <MessageCenterFromContext />
              </Suspense>
            </MessageCenterErrorBoundary>
          ) : null}
        </div>
      </SheetContent>
    </Sheet>
  );
}
